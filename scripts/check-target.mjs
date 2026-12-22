#!/usr/bin/env node
// Copied from security-web-api@494ad2f (starter/scripts/check-target.mjs); changed: header comment, rule codes (C-47 only).
// Target check of the performance topic (C-47): every tool that sends requests (k6 in Docker, curl, a one-off script)
// checks its target here before sending anything. A target is `scheme://host:port` (default port filled in), the list
// is "targets" of qa-targets.json (QA_ALLOWED_TARGETS overrides), `localhost`, `127.0.0.1` and `[::1]` are one machine
// only when "loopbackAliases" is not false. k6/lib/config.js applies the same rule inside k6 (unit test compares them).
// Usage:
//   node scripts/check-target.mjs <url> [<url> ...]   exit 0 when every URL is allowed, 1 when one is not, 2 on bad input
// Also imported by scripts/run-k6.mjs and scripts/check-k6.mjs (assertAllowed, isAllowed).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TARGETS_FILE = 'qa-targets.json';
const DEFAULT_PORT = { 'http:': '80', 'https:': '443', 'ws:': '80', 'wss:': '443' };
const FAMILY = { 'http:': 'http', 'ws:': 'http', 'https:': 'https', 'wss:': 'https' };
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

/** `family://host:port` of a network URL, or null when the URL is not absolute http(s) / ws(s). */
export function targetKey(url, loopbackAliases = true) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const family = FAMILY[u.protocol];
  if (!family) return null;
  const host = u.hostname.toLowerCase();
  return `${family}://${loopbackAliases && LOOPBACK.has(host) ? 'loopback' : host}:${u.port || DEFAULT_PORT[u.protocol]}`;
}

/** Approved targets of the project (cwd = project root). */
export function loadTargets(cwd = process.cwd(), env = process.env) {
  const file = path.join(cwd, TARGETS_FILE);
  const json = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const fromEnv = (env.QA_ALLOWED_TARGETS ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const raw = fromEnv.length ? fromEnv : (json.targets ?? []).map((t, i) => {
    if (!t || typeof t.origin !== 'string') throw new Error(`${TARGETS_FILE}: targets[${i}] sai dạng, cần { "origin": "scheme://host:cổng" } (C-47)`);
    return t.origin;
  });
  // An entry that is not `scheme://host:port` would match nothing and block every run without saying why: stop instead
  for (const o of raw) if (targetKey(o) === null) throw new Error(`${TARGETS_FILE}: đích "${o}" sai dạng, cần "scheme://host:cổng" (C-47)`);
  return { targets: raw, loopbackAliases: json.loopbackAliases !== false };
}

/** True when `url` is an absolute network URL whose scheme://host:port is an approved target. */
export function isAllowed(url, cfg = loadTargets()) {
  const key = targetKey(url, cfg.loopbackAliases);
  return key !== null && cfg.targets.some((t) => targetKey(t, cfg.loopbackAliases) === key);
}

/** Throws with the approved list when `url` is not allowed or the list is empty. */
export function assertAllowed(url, cfg = loadTargets()) {
  if (!cfg.targets.length) throw new Error(`Danh sách đích trống: ghi "targets" của ${TARGETS_FILE} sau HITL #0 (C-47)`);
  if (!isAllowed(url, cfg)) throw new Error(`Đích ngoài danh sách được phép (C-47): ${url}. Được phép: ${cfg.targets.join(', ')}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const urls = process.argv.slice(2);
  if (!urls.length) {
    console.error('Cần ít nhất một URL: node scripts/check-target.mjs <url> [...]');
    process.exit(2);
  }
  let cfg;
  try {
    cfg = loadTargets();
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
  let bad = 0;
  for (const u of urls) {
    const ok = cfg.targets.length > 0 && isAllowed(u, cfg);
    if (!ok) bad++;
    console.log(`${ok ? 'được phép' : 'CHẶN'}  ${u}`);
  }
  if (!cfg.targets.length) console.error(`Danh sách đích trống (${TARGETS_FILE})`);
  process.exit(bad ? 1 : 0);
}
