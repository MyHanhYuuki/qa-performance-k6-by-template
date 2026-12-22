// Docker helpers of run-k6.mjs: every call goes through spawn without a shell, so Git Bash on Windows cannot rewrite
// container paths such as /work/k6/... (MSYS path conversion). The Docker context comes from the DOCKER_CONTEXT
// variable of the Docker CLI; scripts never pass --context.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';

/** Runs `docker <args>` and returns { code, stdout, stderr }. */
export function docker(args, { input, timeoutMs = 300000 } = {}) {
  const r = spawnSync('docker', args, { encoding: 'utf8', input, timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
  if (r.error) return { code: 3, stdout: '', stderr: String(r.error.message) };
  return { code: r.status ?? 3, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/**
 * Same as docker() without blocking the event loop: used for `docker wait`, so the docker stats stream keeps being read
 * (and timestamped) for the whole run. A blocking wait leaves the stats pipe unread; once it is full, docker stats stalls.
 */
export function dockerAsync(args, { timeoutMs = 300000, cmd = 'docker' } = {}) {
  return new Promise((resolve) => {
    let stdout = '', stderr = '', done = false;
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const end = (res) => { if (!done) { done = true; clearTimeout(timer); resolve(res); } };
    const timer = setTimeout(() => { p.kill(); end({ code: 3, stdout, stderr: `${stderr}timeout ${timeoutMs} ms` }); }, timeoutMs);
    p.stdout.setEncoding('utf8').on('data', (d) => { stdout += d; });
    p.stderr.setEncoding('utf8').on('data', (d) => { stderr += d; });
    p.on('error', (e) => end({ code: 3, stdout, stderr: String(e.message) }));
    p.on('close', (code) => end({ code: code ?? 3, stdout, stderr }));
  });
}

/** Image references of docker-compose.yml by service: { app: 'repo@sha256:…', … } (simple two-space indented file). */
export function composeImages(text) {
  const res = {};
  let inServices = false, service = null;
  for (const line of text.replace(/\r/g, '').split('\n')) {
    if (/^\S/.test(line)) { inServices = /^services:\s*$/.test(line); service = null; continue; }
    if (!inServices) continue;
    let m;
    if ((m = /^ {2}([A-Za-z0-9_.-]+):\s*$/.exec(line))) service = m[1];
    else if (service && (m = /^ {4}image:\s*["']?([^"'\s#]+)/.exec(line))) res[service] = m[1];
  }
  return res;
}

export const isPinned = (ref) => /@sha256:[0-9a-f]{64}$/.test(ref || '');

/** "25.80%" -> 25.8 ; "11.62MiB" -> MiB as number ; "1.2GiB" -> 1228.8. */
export function percent(s) {
  const n = parseFloat(String(s).replace('%', ''));
  return Number.isFinite(n) ? n : null;
}
const UNIT = { b: 1 / 1048576, kib: 1 / 1024, kb: 1 / 1024, mib: 1, mb: 1, gib: 1024, gb: 1024, tib: 1048576 };
export function mib(s) {
  const m = /^\s*([\d.]+)\s*([A-Za-z]+)\s*$/.exec(String(s));
  if (!m || UNIT[m[2].toLowerCase()] === undefined) return null;
  return Number((parseFloat(m[1]) * UNIT[m[2].toLowerCase()]).toFixed(2));
}

/** One line of `docker stats --format "{{json .}}"` (control characters of the stream mode removed) -> sample or null. */
export function parseStatsLine(line, t = Date.now()) {
  // eslint-disable-next-line no-control-regex
  const clean = String(line).replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').trim();
  if (!clean.startsWith('{')) return null;
  let j;
  try { j = JSON.parse(clean); } catch { return null; }
  const [used, limit] = String(j.MemUsage || '').split('/');
  return { t, name: j.Name, cpu_pct: percent(j.CPUPerc), mem_mib: mib(used), mem_limit_mib: mib(limit) };
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };

/** Per container: number of samples, CPU % min / median / max (100 % = one core), memory max (MiB). */
export function summarizeStats(samples) {
  const by = {};
  for (const s of samples) (by[s.name] ??= []).push(s);
  const res = {};
  for (const [name, xs] of Object.entries(by)) {
    const cpu = xs.map((x) => x.cpu_pct).filter((x) => x !== null);
    const mem = xs.map((x) => x.mem_mib).filter((x) => x !== null);
    res[name] = {
      samples: xs.length,
      cpu_pct: cpu.length ? { min: Math.min(...cpu), median: Number(median(cpu).toFixed(2)), max: Math.max(...cpu) } : null,
      mem_mib_max: mem.length ? Math.max(...mem) : null,
    };
  }
  return res;
}

/**
 * Starts `docker stats` in stream mode for the containers; each sample is timestamped when its line arrives.
 * Returns { stop(): samples[] }. cmd / args replace the docker command in unit tests (a fake child process).
 */
export function sampleStats(containers, { cmd = 'docker', args = ['stats', '--format', '{{json .}}', ...containers] } = {}) {
  const samples = [];
  const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'ignore'] });
  let buf = '';
  p.stdout.setEncoding('utf8');
  p.stdout.on('data', (d) => {
    const t = Date.now();
    buf += d;
    const parts = buf.split('\n');
    buf = parts.pop();
    for (const l of parts) { const s = parseStatsLine(l, t); if (s) samples.push(s); }
  });
  return { stop: () => { p.kill(); return samples; } };
}

/**
 * Coverage of the samples per container over the run: first / last sample (ms from start) and the share of the run
 * they span. A sampler cut short (as with a blocking wait) shows a low coverage instead of looking complete.
 */
export function statsCoverage(samples, startMs, endMs) {
  const res = {};
  const span = Math.max(1, endMs - startMs);
  for (const s of samples) {
    const c = (res[s.name] ??= { samples: 0, first_ms: null, last_ms: null });
    const t = s.t - startMs;
    c.samples++;
    c.first_ms = c.first_ms === null ? t : Math.min(c.first_ms, t);
    c.last_ms = c.last_ms === null ? t : Math.max(c.last_ms, t);
  }
  for (const c of Object.values(res)) c.coverage_pct = Number((((c.last_ms - c.first_ms) / span) * 100).toFixed(1));
  return res;
}

/** Limits of a container from `docker inspect`: { cpus, memory_mib } (null = no limit). */
export function containerLimits(name) {
  const r = docker(['inspect', '--format', '{{json .HostConfig}}', name]);
  if (r.code !== 0) return null;
  try {
    const h = JSON.parse(r.stdout);
    return { cpus: h.NanoCpus ? h.NanoCpus / 1e9 : null, memory_mib: h.Memory ? h.Memory / 1048576 : null };
  } catch { return null; }
}

/** Repo digests of a local image (proves the pinned digest is what ran). */
export function imageDigests(ref) {
  const r = docker(['image', 'inspect', '--format', '{{json .RepoDigests}}', ref]);
  try { return r.code === 0 ? JSON.parse(r.stdout) : []; } catch { return []; }
}

export const readText = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null);
