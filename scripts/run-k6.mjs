#!/usr/bin/env node
// One k6 run of a feature scenario, in Docker with pinned images, and its record.
// Usage:
//   npm run k6 -- <feature> --scn=SCN-xx --official [--role=baseline|official] [--control=NFR-n --app-env=KEY=VALUE ...]
//   npm run k6 -- <feature> --scn=SCN-xx --draft [--app-env=KEY=VALUE ...]
// Exactly one of --official (record in qa-runs/<feature>/run-results/) or --draft (record in test-results/k6-draft/).
// --official recreates the system under test and its database first (docker compose down -v, up --wait), so each
// official run starts from the same data; --draft reuses the running stack (compose recreates it when its config changed).
// Fault injection (control case): the scenario row of the control case names the variables of the system under test in
// its notes column, as KEY=VALUE (example: QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST=500ms); --app-env=KEY=VALUE
// adds or overrides one for a draft. --control=NFR-n marks a control run: it must end with k6 exit code 99 on a threshold
// of NFR-n. An official run with a fault needs --control, and --control needs a fault.
// Before Docker starts: the same checks as check-k6.mjs, the target guard (check-target.mjs), pinned digests; an official
// run also needs the filled human gates (check-docs.mjs gateIssues: Chốt HITL #1, #2, and Duyệt pre-flight for every
// shape but smoke) and a clean working tree for the files that decide the run (code_hash files).
// Record run-<UTC>.json: commit, code_hash, image digests, environment set, container limits, docker stats samples
// (stream mode), starting row counts of the database, scenario, planned / actual VU, iterations, requests,
// dropped_iterations (absent from the k6 summary = 0), metrics by tag, thresholds with NFR id and value, server
// histogram delta, k6 exit code; plus run-<UTC>.md (k6 summary) and run-<UTC>.log (k6 output).
// Exit codes: 0 thresholds met (control run: red on the target NFR), 1 thresholds failed, control not red on target,
// canary abort or load not delivered, 2 bad input or gate closed, 3 run error (Docker, system not ready, k6 exit code
// other than 0 / 99, no summary, threshold on 0 samples).
// docker wait runs without blocking the event loop (dockerAsync), so the docker stats stream is read and timestamped
// during the whole run; the record keeps the coverage of the samples (stats.coverage).
// Docker is called through spawn without a shell (Windows-safe); the context comes from DOCKER_CONTEXT.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadRun } from '../k6/lib/config.js';
import { loadTargets, assertAllowed } from './check-target.mjs';
import { checkK6 } from './check-k6.mjs';
import { gateIssues } from './check-docs.mjs';
import { STACK } from './lib/stack.mjs';
import { docker, dockerAsync, composeImages, isPinned, sampleStats, summarizeStats, statsCoverage, containerLimits, imageDigests, readText } from './lib/docker.mjs';
import { runId as makeRunId, exitMeaning, codeHash, listFiles, promHistogram, histDelta, extractK6, outcome } from './lib/run-record.mjs';

export function parseArgs(argv) {
  const res = { feature: null, scn: null, official: false, draft: false, role: null, control: null, appEnv: {}, errors: [] };
  for (const a of argv) {
    let m;
    if (a === '--official') res.official = true;
    else if (a === '--draft') res.draft = true;
    else if ((m = /^--scn=(SCN-\d{2,})$/.exec(a))) res.scn = m[1];
    else if ((m = /^--role=(baseline|official)$/.exec(a))) res.role = m[1];
    else if ((m = /^--control=(NFR-\d+)$/.exec(a))) res.control = m[1];
    else if ((m = /^--app-env=([A-Z0-9_]+)=(.*)$/.exec(a))) {
      if (!STACK.appEnvAllowed.test(m[1])) res.errors.push(`--app-env ${m[1]}: chỉ nhận biến làm chậm, làm lỗi có chủ đích (${STACK.appEnvAllowed})`);
      else res.appEnv[m[1]] = m[2];
    } else if (!a.startsWith('--') && !res.feature) res.feature = a;
    else res.errors.push(`tham số lạ: ${a}`);
  }
  if (!res.feature || !/^[A-Za-z0-9._-]+$/.test(res.feature)) res.errors.push('cần tên feature (thư mục qa-runs/<feature>)');
  if (!res.scn) res.errors.push('cần --scn=SCN-xx');
  if (res.official === res.draft) res.errors.push('cần đúng một trong --official, --draft');
  if (res.control && res.role) res.errors.push('--control là vai riêng (control), không đi cùng --role');
  if (res.draft && res.role) res.errors.push('--role chỉ cho lần chạy chính thức');
  res.role = res.control ? 'control' : res.role ?? (res.official ? 'official' : 'draft');
  return res;
}

/** KEY=VALUE tokens of a scenario's notes that name a fault variable of the system under test. */
export function faultEnv(notes) {
  const res = {};
  for (const m of String(notes || '').matchAll(/\b([A-Z][A-Z0-9_]+)=([^\s;,]+)/g)) if (STACK.appEnvAllowed.test(m[1])) res[m[1]] = m[2];
  return res;
}

/** A control run needs a fault; an official run with a fault must be declared a control run. */
export function faultRules({ official, control, fault }) {
  const n = Object.keys(fault).length;
  if (control && !n) return '--control cần lỗi có chủ đích: biến KEY=VALUE ở cột notes của kịch bản hay --app-env';
  if (official && n && !control) return `kịch bản có lỗi có chủ đích (${Object.keys(fault).join(', ')}): lần chạy chính thức phải khai --control=NFR-n`;
  return null;
}

const ROOT = process.cwd();
const rel = (...p) => path.join(ROOT, ...p);
const compose = (args, opts) => docker(['compose', '-f', STACK.composeFile, ...args], opts);
const fail = (code, msg) => { console.error(msg); process.exit(code); };

async function httpText(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
    return { status: r.status, text: await r.text() };
  } catch (e) {
    return { status: 0, text: String(e.message) };
  }
}

async function waitReady(cfg) {
  const url = `${STACK.baseUrlFromHost}${STACK.readyPath}`;
  assertAllowed(url, cfg);
  const until = Date.now() + STACK.readyTimeoutSeconds * 1000;
  while (Date.now() < until) {
    if ((await httpText(url)).status === 200) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

function dbCounts() {
  const res = {};
  for (const t of STACK.db.countTables) {
    const r = docker(['exec', STACK.containers.db, 'psql', '-U', STACK.db.user, '-d', STACK.db.name, '-tAc', `select count(*) from ${t}`]);
    res[t] = r.code === 0 ? Number(r.stdout.trim()) : null;
  }
  return res;
}

async function serverHist(cfg) {
  const url = `${STACK.baseUrlFromHost}${STACK.metricsPath}`;
  assertAllowed(url, cfg);
  const r = await httpText(url);
  return r.status === 200 ? Object.fromEntries(STACK.serverPaths.map((p) => [p, promHistogram(r.text, STACK.serverMetric, p)])) : null;
}

function gitFacts(files) {
  const sha = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' });
  const st = spawnSync('git', ['status', '--porcelain', '--', ...files], { encoding: 'utf8' });
  return { commit: sha.status === 0 ? sha.stdout.trim() : null, dirty: st.status === 0 ? st.stdout.trim().length > 0 : null };
}

async function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.errors.length) fail(2, `run-k6: ${a.errors.join('; ')}`);
  const fdir = rel('qa-runs', a.feature);
  if (!fs.existsSync(fdir)) fail(2, `Không có thư mục qa-runs/${a.feature}`);

  // 1. Static gate: same rules as npm run check:k6, then the run configuration k6 will build.
  const gate = checkK6({ root: ROOT, features: [a.feature] });
  if (gate.errors.length) fail(2, `check-k6 còn lỗi, không chạy:\n${gate.errors.map((x) => `  ${x}`).join('\n')}`);
  let cfg, run;
  try {
    cfg = loadTargets(ROOT);
    assertAllowed(STACK.baseUrlInNetwork, cfg);
    run = loadRun({
      env: { ...process.env, BASE_URL: STACK.baseUrlInNetwork, SCN: a.scn },
      targetsText: readText(rel('qa-targets.json')),
      scenariosText: readText(path.join(fdir, 'scenarios.csv')),
      nfrText: readText(path.join(fdir, 'nfr.csv')),
    });
  } catch (e) {
    fail(2, `run-k6: ${e.message}`);
  }
  // Fault of the run: KEY=VALUE tokens of the scenario notes, then --app-env.
  const fault = { ...faultEnv(run.row.notes), ...a.appEnv };
  const faultErr = faultRules({ official: a.official, control: a.control, fault });
  if (faultErr) fail(2, `run-k6: ${faultErr}`);
  a.appEnv = fault;
  if (a.control && !Object.values(run.trace).some((ids) => ids.split(';').includes(a.control))) fail(2, `--control=${a.control}: ${a.scn} không chấm NFR này (cột nfr_ids)`);
  const files = ['docker-compose.yml', 'qa-targets.json', 'scripts/run-k6.mjs', ...listFiles(ROOT, 'k6'), ...listFiles(ROOT, 'scripts/lib'),
    `qa-runs/${a.feature}/nfr.csv`, `qa-runs/${a.feature}/scenarios.csv`];
  const git = gitFacts(files);
  if (a.official) {
    const gates = gateIssues({ root: ROOT, feature: a.feature, hitl1: true, hitl2: true, preflight: run.shape !== 'smoke' });
    if (gates.length) fail(2, `run-k6: cổng của người chưa mở cho lần chạy chính thức ${run.shape}:\n${gates.map((x) => `  ${x}`).join('\n')}`);
    if (git.dirty === true) fail(2, 'run-k6: file quyết định lần chạy (k6/, scripts/lib/, nfr.csv, scenarios.csv, compose) có thay đổi chưa commit; commit trước lần chạy chính thức (PF-07)');
  }
  const images = composeImages(readText(rel(STACK.composeFile)) ?? '');
  for (const s of Object.values(STACK.services)) if (!isPinned(images[s])) fail(2, `${STACK.composeFile}: ảnh của dịch vụ ${s} chưa ghim digest (@sha256:…)`);
  if (docker(['version', '--format', '{{.Server.Version}}']).code !== 0) fail(3, 'Docker không chạy (kiểm DOCKER_CONTEXT và Docker Desktop)');

  // 2. System under test: recreated for official runs; fault injection through an env file read by docker-compose.yml.
  const id = makeRunId();
  const work = rel('test-results', 'k6');
  const outDir = path.join(work, 'out');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const appEnvFile = path.join(work, 'app.env');
  if (Object.keys(a.appEnv).length) fs.writeFileSync(appEnvFile, Object.entries(a.appEnv).map(([k, v]) => `${k}=${v}\n`).join(''));
  else fs.rmSync(appEnvFile, { force: true });
  docker(['rm', '-f', STACK.containers.k6]);
  if (a.official) {
    const down = compose(['down', '-v', '--remove-orphans']);
    if (down.code !== 0) fail(3, `docker compose down lỗi: ${down.stderr.trim()}`);
  }
  const up = compose(['up', '-d', '--wait', STACK.services.db, STACK.services.app]);
  if (up.code !== 0) fail(3, `docker compose up lỗi: ${up.stderr.trim()}`);
  if (!(await waitReady(cfg))) fail(3, `Hệ thống không sẵn sàng sau ${STACK.readyTimeoutSeconds}s (${STACK.baseUrlFromHost}${STACK.readyPath})`);
  const dbStart = dbCounts();
  const histBefore = await serverHist(cfg);

  // 3. k6 in its own container on the compose network, sampled with docker stats in stream mode.
  const k6Env = { FEATURE: a.feature, SCN: a.scn, SHAPE: run.shape, BASE_URL: STACK.baseUrlInNetwork, RUN_ID: id };
  if (process.env.QA_ALLOWED_TARGETS) k6Env.QA_ALLOWED_TARGETS = process.env.QA_ALLOWED_TARGETS;
  const started = new Date();
  const start = compose(['run', '-d', '--no-deps', '--name', STACK.containers.k6,
    ...Object.entries(k6Env).flatMap(([k, v]) => ['-e', `${k}=${v}`]),
    STACK.services.k6, 'run', '--quiet', `/work/${STACK.journey}`]);
  if (start.code !== 0) fail(3, `Không khởi động được k6: ${start.stderr.trim()}`);
  const sampler = sampleStats([STACK.containers.app, STACK.containers.db, STACK.containers.k6]);
  const limits = Object.fromEntries(Object.values(STACK.containers).map((c) => [c, containerLimits(c)]));
  const waited = await dockerAsync(['wait', STACK.containers.k6], { timeoutMs: 6 * 3600 * 1000 });
  const samples = sampler.stop();
  const finished = new Date();
  const exitCode = waited.code === 0 && /^\d+$/.test(waited.stdout.trim()) ? Number(waited.stdout.trim()) : -1;
  const logs = docker(['logs', STACK.containers.k6]);
  docker(['rm', '-f', STACK.containers.k6]);
  const histAfter = await serverHist(cfg);

  // 4. Record. The summary is already stripped of setup_data by k6/lib/summary.js; refuse to write a token anyway.
  const summaryText = readText(path.join(outDir, 'summary.json'));
  if (summaryText && /"setup_data"|Token [A-Za-z0-9]{16}/.test(summaryText)) fail(3, 'summary.json còn setup_data hay token: không ghi kết quả (kiểm k6/lib/summary.js)');
  const summary = summaryText ? JSON.parse(summaryText) : null;
  const k6 = summary ? extractK6(summary, run.trace, run.shape) : { counts: null, thresholds: [], metrics: {}, duration_s: null };
  const sc = run.options.scenarios[run.shape];
  const record = {
    run_id: id,
    mode: a.official ? 'official' : 'draft',
    role: a.role,
    control_nfr: a.control,
    feature: a.feature,
    scenario: { ...run.row, executor_options: sc },
    started_at: started.toISOString(),
    finished_at: finished.toISOString(),
    ...git,
    code_hash: codeHash(ROOT, files),
    images: Object.fromEntries(Object.entries(STACK.services).map(([k, s]) => [k, { ref: images[s], local_digests: imageDigests(images[s]) }])),
    env: { k6: k6Env, app: a.appEnv },
    limits,
    db_start: dbStart,
    stats: { mode: 'docker stats stream', per_container: summarizeStats(samples), coverage: statsCoverage(samples, started.getTime(), finished.getTime()), samples: samples.map((s) => [s.name, s.t - started.getTime(), s.cpu_pct, s.mem_mib]) },
    planned: { vus_pre: sc.preAllocatedVUs ?? sc.vus, vus_max: sc.maxVUs ?? sc.vus, iterations: run.plannedIterations, seconds: run.plannedSeconds },
    actual: k6.counts,
    k6_duration_s: k6.duration_s,
    thresholds: k6.thresholds,
    metrics: k6.metrics,
    server: histBefore && histAfter ? { metric: STACK.serverMetric, paths: Object.fromEntries(STACK.serverPaths.map((p) => [p, histDelta(histBefore[p], histAfter[p])])) } : null,
    k6_exit_code: exitCode,
    k6_exit_meaning: exitMeaning(exitCode),
  };
  record.outcome = outcome({ exitCode, thresholds: k6.thresholds, controlNfr: a.control, hasSummary: Boolean(summary) });
  const dest = a.official ? path.join(fdir, 'run-results') : rel('test-results', 'k6-draft', a.feature);
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, `${id}.json`), `${JSON.stringify(record, null, 2)}\n`);
  const md = readText(path.join(outDir, 'summary.md'));
  if (md) fs.writeFileSync(path.join(dest, `${id}.md`), md);
  fs.writeFileSync(path.join(dest, `${id}.log`), `${logs.stdout}${logs.stderr}`.replace(/\r/g, ''));
  JSON.parse(fs.readFileSync(path.join(dest, `${id}.json`), 'utf8')); // read back after write (doc-standard-core.md section 12)

  const failed = k6.thresholds.filter((t) => !t.ok).map((t) => `${t.nfr ?? '?'} ${t.key} ${t.expr} (đo ${t.value})`);
  const c = k6.counts ?? {};
  console.log(`${id} ${record.mode}/${record.role} ${a.scn}: k6 exit ${exitCode} (${record.k6_exit_meaning}), outcome ${record.outcome}; `
    + `iterations ${c.main_iterations ?? '-'}/${run.plannedIterations ?? '-'} kế hoạch, dropped ${c.dropped_iterations ?? '-'}, reqs ${c.http_reqs ?? '-'}`
    + `; docker stats ${samples.length} mẫu, phủ ${Object.entries(record.stats.coverage).map(([n, x]) => `${n} ${x.coverage_pct}%`).join(', ') || '-'}`
    + `${failed.length ? `; hỏng: ${failed.join('; ')}` : ''} -> ${path.relative(ROOT, dest).split(path.sep).join('/')}/${id}.json`);
  const ok = record.outcome === 'thresholds-ok' || record.outcome === 'control-red-on-target';
  const bad = ['thresholds-failed', 'canary-abort', 'load-not-delivered'].includes(record.outcome) || record.outcome.startsWith('control-');
  process.exit(ok ? 0 : bad ? 1 : 3);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
