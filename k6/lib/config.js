// Run configuration of a k6 journey: target guard, load shape, scenarios and thresholds.
// Plain functions without any k6 import, so the same code runs in k6 (the journey passes the text it read with open())
// and in Node (scripts/check-k6.mjs, scripts/run-k6.mjs, scripts/build-slo.mjs, unit tests).
// Rules: thresholds come only from approved rows of qa-runs/<feature>/nfr.csv listed by the scenario row (column
// nfr_ids), plus the fixed safety thresholds of the canary scenario; the load shape comes from the SHAPE variable and the
// numbers from qa-runs/<feature>/scenarios.csv; the target must be in qa-targets.json (same rule as
// scripts/check-target.mjs, C-47). Frames of both CSV files: tooling-performance-k6.md section 5.
import { csv } from './csv.js';

export const NFR_HEADER = 'id,journey,metric,stat,threshold,unit,load_type,source,approved';
export const SCN_HEADER = 'id,shape,executor,rate,duration,vus,nfr_ids,notes';

/** Load shape -> the only executor allowed for it (column executor of scenarios.csv must repeat it). */
export const SHAPES = {
  smoke: 'constant-vus',
  load: 'constant-arrival-rate',
  stress: 'ramping-arrival-rate',
  spike: 'ramping-arrival-rate',
  soak: 'constant-arrival-rate',
  ci: 'constant-arrival-rate',
};
const CI_MAX_SECONDS = 60;

/** Canary: 1 VU on a cheap endpoint for the whole run; stops the run early when the system under test breaks. */
export const CANARY_SCENARIO = 'canary';
export const CANARY_THRESHOLDS = {
  'http_req_failed{scenario:canary}': [{ threshold: 'rate<0.1', abortOnFail: true, delayAbortEval: '10s' }],
  'http_req_duration{scenario:canary}': [{ threshold: 'p(95)<1000', abortOnFail: true, delayAbortEval: '10s' }],
};

// Load actually delivered (tooling-performance-k6.md section 4): an arrival-rate run may drop at most 1 % of the planned
// iterations (safety threshold on dropped_iterations of the main scenario, k6 exits 99 above it), and build-slo.mjs
// scores a run only when the main scenario ran at least 95 % of the planned iterations.
export const LOAD_TOLERANCE = { dropped: 0.01, iterations: 0.05 };
/** Trace id of the load safety threshold (not an NFR; never scores an NFR). */
export const LOAD_SAFETY = 'load-delivery';

// "count" keeps the number of samples of every Trend in the summary: a threshold on a tagged sub-metric without any
// sample passes in k6 (p95 of nothing is 0), so build-slo.mjs refuses a threshold measured on 0 samples.
const DEFAULT_TREND_STATS = ['count', 'avg', 'min', 'med', 'max', 'p(90)', 'p(95)'];
const TREND = /^(http_req_duration|http_req_waiting|http_req_blocked|http_req_connecting|http_req_sending|http_req_receiving|http_req_tls_handshaking|iteration_duration)$/;
const RATE = /^(http_req_failed|checks)$/;
const COUNTER = /^(dropped_iterations|http_reqs|iterations|data_received|data_sent)$/;
/** Metrics that carry only the scenario tag, never the journey tag of a request: column journey must be "*". */
export const NO_JOURNEY_TAG = /^(dropped_iterations|iterations)$/;

// ---------- target guard (same rule as scripts/check-target.mjs, without node:fs or URL) ----------
const DEFAULT_PORT = { http: '80', https: '443', ws: '80', wss: '443' };
const FAMILY = { http: 'http', ws: 'http', https: 'https', wss: 'https' };
const LOOPBACK = ['localhost', '127.0.0.1', '[::1]'];

/** `family://host:port` of an absolute http(s) / ws(s) URL, or null. */
export function targetKey(url, loopbackAliases = true) {
  const m = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/(?:[^@/?#]*@)?(\[[^\]]+\]|[^:/?#]+)(?::(\d+))?(?:[/?#]|$)/.exec(String(url).trim());
  if (!m) return null;
  const scheme = m[1].toLowerCase();
  if (!FAMILY[scheme]) return null;
  const host = m[2].toLowerCase();
  const port = m[3] ? String(Number(m[3])) : DEFAULT_PORT[scheme];
  return `${FAMILY[scheme]}://${loopbackAliases && LOOPBACK.indexOf(host) >= 0 ? 'loopback' : host}:${port}`;
}

/** Approved targets from the text of qa-targets.json (QA_ALLOWED_TARGETS in env overrides). */
export function parseTargets(text, env = {}) {
  const json = text ? JSON.parse(text) : {};
  const fromEnv = String(env.QA_ALLOWED_TARGETS || '').split(',').map((x) => x.trim()).filter(Boolean);
  const raw = fromEnv.length ? fromEnv : (json.targets || []).map((t) => (t && typeof t.origin === 'string' ? t.origin : ''));
  for (const o of raw) if (targetKey(o) === null) throw new Error(`qa-targets.json: đích "${o}" sai dạng, cần "scheme://host:cổng" (C-47)`);
  return { targets: raw, loopbackAliases: json.loopbackAliases !== false };
}

export function isAllowed(url, cfg) {
  const key = targetKey(url, cfg.loopbackAliases);
  return key !== null && cfg.targets.some((t) => targetKey(t, cfg.loopbackAliases) === key);
}

export function assertTarget(url, cfg) {
  if (!cfg.targets.length) throw new Error('Danh sách đích trống: ghi "targets" của qa-targets.json sau HITL #0 (C-47)');
  if (!isAllowed(url, cfg)) throw new Error(`Đích ngoài danh sách được phép (C-47): ${url}. Được phép: ${cfg.targets.join(', ')}`);
}

// ---------- CSV of the feature ----------
function header(text) {
  return String(text).replace(/^﻿/, '').split(/\r?\n/)[0].trim();
}

export function parseNfr(text) {
  if (header(text) !== NFR_HEADER) throw new Error(`nfr.csv: dòng tiêu đề phải là "${NFR_HEADER}"`);
  return csv(text);
}

export function parseScenarios(text) {
  if (header(text) !== SCN_HEADER) throw new Error(`scenarios.csv: dòng tiêu đề phải là "${SCN_HEADER}"`);
  return csv(text);
}

export const listIds = (s) => String(s || '').split(/[;\s]+/).map((x) => x.trim()).filter(Boolean);

/** "90s", "2m", "1h30m", "1m30s" -> seconds; throws on other text. */
export function parseDuration(s) {
  const t = String(s).trim();
  if (!/^(\d+h)?(\d+m)?(\d+s)?$/.test(t) || !t) throw new Error(`thời lượng "${s}" sai dạng (vd 30s, 5m, 1h30m)`);
  let total = 0;
  for (const m of t.matchAll(/(\d+)([hms])/g)) total += Number(m[1]) * { h: 3600, m: 60, s: 1 }[m[2]];
  if (total <= 0) throw new Error(`thời lượng "${s}" phải > 0`);
  return total;
}

/** Column vus: "10" (pre-allocated = max = 10) or "10/50" (pre-allocated 10, max 50). */
export function parseVus(s) {
  const m = /^(\d+)(?:\/(\d+))?$/.exec(String(s).trim());
  if (!m) throw new Error(`vus "${s}" sai dạng (vd 10 hay 10/50)`);
  const pre = Number(m[1]), max = m[2] ? Number(m[2]) : pre;
  if (pre < 1 || max < pre) throw new Error(`vus "${s}": cần 1 ≤ số cấp trước ≤ số tối đa`);
  return { pre, max };
}

const sec = (n) => `${Math.max(1, Math.round(n))}s`;

/** k6 scenario object of the main journey for one row of scenarios.csv. */
export function buildScenario(row, shape, exec = 'journey') {
  if (!SHAPES[shape]) throw new Error(`SHAPE "${shape}" không có; chọn một trong ${Object.keys(SHAPES).join(', ')}`);
  if (row.shape !== shape) throw new Error(`${row.id}: cột shape là "${row.shape}", lần chạy chọn SHAPE=${shape}`);
  if (row.executor !== SHAPES[shape]) throw new Error(`${row.id}: hình tải ${shape} dùng executor ${SHAPES[shape]}, bảng ghi "${row.executor}"`);
  const d = parseDuration(row.duration);
  const { pre, max } = parseVus(row.vus);
  if (shape === 'smoke') return { executor: 'constant-vus', vus: pre, duration: sec(d), exec };
  const rate = Number(row.rate);
  if (!(rate > 0) || !Number.isInteger(rate)) throw new Error(`${row.id}: rate "${row.rate}" phải là số nguyên > 0 (iteration mỗi giây)`);
  if (shape === 'ci' && d > CI_MAX_SECONDS) throw new Error(`${row.id}: hình ci tối đa ${CI_MAX_SECONDS}s`);
  if (SHAPES[shape] === 'constant-arrival-rate') return { executor: 'constant-arrival-rate', rate, timeUnit: '1s', duration: sec(d), preAllocatedVUs: pre, maxVUs: max, exec };
  const low = Math.max(1, Math.round(rate / 10));
  const stages = shape === 'stress'
    ? [{ target: rate, duration: sec(d * 0.2) }, { target: rate, duration: sec(d * 0.6) }, { target: 0, duration: sec(d * 0.2) }]
    : [{ target: low, duration: sec(d * 0.3) }, { target: rate, duration: sec(d * 0.05) }, { target: rate, duration: sec(d * 0.3) }, { target: low, duration: sec(d * 0.05) }, { target: low, duration: sec(d * 0.3) }];
  return { executor: 'ramping-arrival-rate', startRate: low, timeUnit: '1s', stages, preAllocatedVUs: pre, maxVUs: max, exec };
}

/** Seconds a scenario runs (canary runs as long as the main scenario). */
export function scenarioSeconds(sc) {
  if (sc.stages) return sc.stages.reduce((a, s) => a + parseDuration(s.duration), 0);
  return parseDuration(sc.duration);
}

/** Iterations the scenario plans (arrival-rate only; constant-vus has no fixed number). */
export function plannedIterations(sc) {
  if (sc.executor === 'constant-arrival-rate') return sc.rate * parseDuration(sc.duration);
  if (sc.executor === 'ramping-arrival-rate') {
    let from = sc.startRate, total = 0;
    for (const s of sc.stages) { const t = parseDuration(s.duration); total += ((from + s.target) / 2) * t; from = s.target; }
    return Math.round(total);
  }
  return null;
}

/** One nfr.csv row -> { key, expr, stat }. Units: ms, s (durations), % or ratio (rates), count (counters). */
export function nfrThreshold(r) {
  const m = /^(<=|>=|<|>|==|!=)\s*(\d+(?:\.\d+)?)$/.exec(String(r.threshold).trim());
  if (!m) throw new Error(`${r.id}: threshold "${r.threshold}" sai dạng (vd <300, >99)`);
  const [, op, num] = m;
  let value = Number(num);
  const stat = String(r.stat).trim();
  if (TREND.test(r.metric)) {
    if (!/^(avg|min|med|max|p\((\d+(\.\d+)?)\))$/.test(stat)) throw new Error(`${r.id}: metric ${r.metric} là Trend, stat phải là avg, min, med, max hay p(N)`);
    const pn = /^p\((.+)\)$/.exec(stat);
    if (pn && !(Number(pn[1]) >= 0 && Number(pn[1]) <= 100)) throw new Error(`${r.id}: phân vị ${stat} ngoài 0 → 100`);
    if (r.unit === 's') value *= 1000;
    else if (r.unit !== 'ms') throw new Error(`${r.id}: metric thời gian dùng đơn vị ms hay s, bảng ghi "${r.unit}"`);
  } else if (RATE.test(r.metric)) {
    if (stat !== 'rate') throw new Error(`${r.id}: metric ${r.metric} là Rate, stat phải là rate`);
    if (r.unit === '%') value /= 100;
    else if (r.unit !== 'ratio') throw new Error(`${r.id}: metric tỉ lệ dùng đơn vị % hay ratio, bảng ghi "${r.unit}"`);
  } else if (COUNTER.test(r.metric)) {
    if (stat !== 'count' && stat !== 'rate') throw new Error(`${r.id}: metric ${r.metric} là Counter, stat phải là count hay rate`);
    if (r.unit !== 'count') throw new Error(`${r.id}: metric đếm dùng đơn vị count, bảng ghi "${r.unit}"`);
  } else throw new Error(`${r.id}: metric "${r.metric}" chưa hỗ trợ (thêm vào config.js khi cần)`);
  const journey = String(r.journey || '').trim();
  if (!journey) throw new Error(`${r.id}: cột journey trống (tên tag journey của hành trình, hay * cho mọi request)`);
  if (NO_JOURNEY_TAG.test(r.metric) && journey !== '*') throw new Error(`${r.id}: metric ${r.metric} chỉ mang tag scenario, không mang tag journey; cột journey phải là *`);
  const key = journey && journey !== '*' ? `${r.metric}{journey:${journey}}` : r.metric;
  return { key, expr: `${stat}${op}${Number(value.toFixed(6))}`, stat };
}

/**
 * Approved NFR rows of one scenario -> k6 thresholds (canary included) and the trace "<key> <expr>" -> NFR id.
 * Empty nfr_ids: a scenario that scores nothing (background load, notes "không chấm điểm"); only the canary applies.
 */
export function buildThresholds(nfrRows, row, shape) {
  const thresholds = {};
  const trace = {};
  const stats = new Set(DEFAULT_TREND_STATS);
  const ids = listIds(row.nfr_ids);
  for (const id of ids) {
    const r = nfrRows.find((x) => x.id === id);
    if (!r) throw new Error(`${row.id}: ${id} không có trong nfr.csv`);
    if (String(r.approved).trim().toLowerCase() !== 'yes') throw new Error(`${row.id}: ${id} chưa duyệt (cột approved khác "yes"); ngưỡng chỉ lấy từ dòng đã duyệt`);
    const types = listIds(r.load_type);
    if (!types.includes('*') && !types.includes(shape)) throw new Error(`${row.id}: ${id} áp cho load_type "${r.load_type}", không cho hình ${shape}`);
    const { key, expr, stat } = nfrThreshold(r);
    if (key.indexOf('scenario:canary') >= 0) throw new Error(`${id}: khoá của scenario canary là ngưỡng an toàn của code mẫu, không đặt trong nfr.csv`);
    thresholds[key] = thresholds[key] || [];
    if (thresholds[key].indexOf(expr) < 0) thresholds[key].push(expr);
    trace[`${key} ${expr}`] = trace[`${key} ${expr}`] ? `${trace[`${key} ${expr}`]};${id}` : id;
    if (/^(avg|min|med|max|p\(.+\))$/.test(stat)) stats.add(stat);
  }
  for (const [k, v] of Object.entries(CANARY_THRESHOLDS)) thresholds[k] = v.map((x) => ({ ...x }));
  return { thresholds, trace, trendStats: [...stats] };
}

/**
 * Everything a journey needs: options for k6, base URL, chosen row, trace of thresholds.
 * env: __ENV (FEATURE, SCN, SHAPE, BASE_URL, QA_ALLOWED_TARGETS); *Text: content of the files read with open();
 * report: metric keys the summary must show even without an NFR (k6 lists a tagged sub-metric only when it has a
 * threshold, so each gets an empty threshold list that never fails). The main scenario's iterations and requests are
 * always reported, to compare actual with planned numbers without the canary.
 */
export function loadRun({ env, targetsText, scenariosText, nfrText, report = [] }) {
  const baseUrl = env.BASE_URL;
  if (!baseUrl) throw new Error('Thiếu biến BASE_URL (đặt bởi scripts/run-k6.mjs)');
  assertTarget(baseUrl, parseTargets(targetsText, env));
  if (!env.SCN) throw new Error('Thiếu biến SCN (mã kịch bản SCN-xx của scenarios.csv)');
  const rows = parseScenarios(scenariosText);
  const row = rows.find((x) => x.id === env.SCN);
  if (!row) throw new Error(`scenarios.csv không có ${env.SCN}`);
  const shape = env.SHAPE || row.shape;
  const main = buildScenario(row, shape);
  const { thresholds, trace, trendStats } = buildThresholds(parseNfr(nfrText), row, shape);
  const seconds = scenarioSeconds(main);
  const planned = plannedIterations(main);
  if (planned !== null) {
    // Safety threshold of the load really delivered (arrival-rate shapes): too many dropped iterations fail the run.
    const k = `dropped_iterations{scenario:${shape}}`;
    const expr = `count<=${Math.floor(planned * LOAD_TOLERANCE.dropped)}`;
    thresholds[k] = [...(thresholds[k] || []), expr];
    trace[`${k} ${expr}`] = LOAD_SAFETY;
  }
  for (const k of [`iterations{scenario:${shape}}`, `http_reqs{scenario:${shape}}`, `dropped_iterations{scenario:${shape}}`, ...report]) {
    if (!thresholds[k]) thresholds[k] = [];
  }
  return {
    baseUrl: baseUrl.replace(/\/+$/, ''),
    shape,
    row,
    trace,
    plannedIterations: planned,
    plannedSeconds: seconds,
    options: {
      scenarios: {
        [shape]: main,
        [CANARY_SCENARIO]: { executor: 'constant-vus', vus: 1, duration: sec(seconds), exec: 'canary' },
      },
      thresholds,
      summaryTrendStats: trendStats,
    },
  };
}
