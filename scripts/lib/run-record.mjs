// Pure helpers of run-k6.mjs and build-slo.mjs: run id, code hash, k6 exit codes, server histogram delta, the measured
// value of each threshold. No Docker, no network (unit-tested with node --test).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { counts, thresholdResults } from '../../k6/lib/summary.js';
import { LOAD_SAFETY } from '../../k6/lib/config.js';

/** run-<UTC> from a Date: run-20261223T101500Z. */
export const runId = (d = new Date()) => `run-${d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')}`;

/** Exit codes of k6 v2.4.0 (errext/exitcodes/codes.go); 99 is the only "thresholds have failed". */
export const K6_EXIT = {
  0: 'ok', 97: 'cloud-test-run-failed', 98: 'cloud-failed-to-get-progress', 99: 'thresholds-have-failed',
  100: 'setup-timeout', 101: 'teardown-timeout', 102: 'generic-timeout', 103: 'stopped-by-rest-api', 104: 'invalid-config',
  105: 'external-abort', 106: 'cannot-start-rest-api', 107: 'script-exception', 108: 'script-aborted', 109: 'go-panic',
  110: 'marked-as-failed',
};
export const exitMeaning = (code) => K6_EXIT[code] ?? (code === 255 ? 'k6-error (module not found or bad command)' : 'unknown');

/** sha256 (first 16 hex) over the files that decide what a run does; missing files are named in the hash input. */
export function codeHash(root, files) {
  const h = crypto.createHash('sha256');
  for (const f of [...files].sort()) {
    const p = path.join(root, f);
    h.update(`${f}\n`);
    h.update(fs.existsSync(p) ? fs.readFileSync(p, 'utf8').replace(/\r/g, '') : '<missing>');
  }
  return h.digest('hex').slice(0, 16);
}

/** Files under a folder, relative to root, forward slashes. */
export function listFiles(root, dir) {
  const acc = [];
  const w = (d) => {
    if (!fs.existsSync(path.join(root, d))) return;
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const q = `${d}/${e.name}`;
      if (e.isDirectory()) w(q); else acc.push(q);
    }
  };
  w(dir);
  return acc;
}

/** Classic Prometheus histogram lines of one metric with label path="<p>" -> { count, sum, buckets: {le: n} } summed over other labels. */
export function promHistogram(text, metric, pathLabel) {
  const res = { count: 0, sum: 0, buckets: {} };
  const re = new RegExp(`^${metric}_(bucket|sum|count)\\{([^}]*)\\}\\s+([0-9.eE+-]+|NaN|\\+Inf)\\s*$`);
  for (const line of String(text || '').split('\n')) {
    const m = re.exec(line.trim());
    if (!m) continue;
    const labels = Object.fromEntries([...m[2].matchAll(/(\w+)="((?:[^"\\]|\\.)*)"/g)].map((x) => [x[1], x[2]]));
    if (labels.path !== pathLabel) continue;
    const v = Number(m[3]);
    if (m[1] === 'count') res.count += v;
    else if (m[1] === 'sum') res.sum += v;
    else res.buckets[labels.le] = (res.buckets[labels.le] ?? 0) + v;
  }
  return res;
}

/** after - before of two promHistogram results; mean in ms (null without requests). */
export function histDelta(before, after) {
  const count = after.count - before.count;
  const sum = after.sum - before.sum;
  const buckets = {};
  for (const le of Object.keys(after.buckets)) buckets[le] = after.buckets[le] - (before.buckets[le] ?? 0);
  return { count, sum_s: Number(sum.toFixed(6)), mean_ms: count > 0 ? Number(((sum / count) * 1000).toFixed(2)) : null, buckets };
}

/** Value a threshold expression reads from a k6 metric: "p(95)<300" -> values["p(95)"]. */
export function measured(summary, key, expr) {
  const stat = /^([a-z]+(?:\([\d.]+\))?)/.exec(expr)?.[1];
  const v = summary?.metrics?.[key]?.values;
  if (!v || !stat) return null;
  if (stat === 'count' && v.count === undefined) return 0;
  return typeof v[stat] === 'number' ? Number(v[stat].toFixed(4)) : null;
}

/**
 * Samples behind a threshold: Trend -> values.count (summaryTrendStats has "count"), Rate -> passes + fails, Counter ->
 * null (a counter of 0 is a real value). 0 means the tagged sub-metric received nothing (wrong tag, journey not run).
 */
export function sampleCount(summary, key) {
  const m = summary?.metrics?.[key];
  const v = m?.values;
  if (!m || !v) return 0;
  if (m.type === 'trend') return typeof v.count === 'number' ? v.count : null;
  if (m.type === 'rate') return (v.passes ?? 0) + (v.fails ?? 0);
  return null;
}

/** Facts of a k6 summary for the run record: counts (missing dropped_iterations = 0), thresholds with NFR, value and samples, metrics. */
export function extractK6(summary, trace, main) {
  const thresholds = thresholdResults(summary, trace).map((t) => ({ ...t, value: measured(summary, t.key, t.expr), samples: sampleCount(summary, t.key) }));
  const metrics = {};
  for (const [k, m] of Object.entries(summary?.metrics ?? {})) {
    if (m.type === 'trend' || m.type === 'rate' || k === 'dropped_iterations') metrics[k] = m.values;
  }
  return { counts: counts(summary, main), thresholds, metrics, duration_s: Number(((summary?.state?.testRunDurationMs ?? 0) / 1000).toFixed(1)) };
}

/** Outcomes that score an NFR in build-slo.mjs (scored runs) and the only valid outcome of a control run. */
export const SCORED_OUTCOMES = ['thresholds-ok', 'thresholds-failed'];
export const CONTROL_OK = 'control-red-on-target';
const isNfr = (t) => t.nfr && t.nfr !== 'canary' && t.nfr !== LOAD_SAFETY;

/**
 * Outcome of a run, checked in this order:
 *   run-error              no summary file, or k6 exit code other than 0 / 99 (env, script, manual stop): no verdict
 *   empty-metric           a threshold of an NFR was measured on 0 samples (tag of nfr.csv not used by the journey)
 *   canary-abort           a canary threshold failed: the system stopped answering, the run was cut short
 *   control-red-on-target  control run (fault injected): k6 exits 99 AND a threshold of the target NFR failed
 *   control-red-elsewhere, control-not-red   control run that did not prove the target oracle can fail
 *   load-not-delivered     the load safety threshold failed (dropped iterations above tolerance): no verdict on NFRs
 *   thresholds-ok          exit 0, every threshold met; thresholds-failed: exit 99 on an NFR threshold
 */
export function outcome({ exitCode, thresholds, controlNfr, hasSummary = true }) {
  const failed = thresholds.filter((t) => !t.ok);
  if (!hasSummary || (exitCode !== 0 && exitCode !== 99)) return 'run-error';
  if (thresholds.some((t) => isNfr(t) && t.samples === 0)) return 'empty-metric';
  if (failed.some((t) => t.nfr === 'canary')) return 'canary-abort';
  if (controlNfr) {
    if (exitCode !== 99) return 'control-not-red';
    return failed.some((t) => String(t.nfr ?? '').split(';').includes(controlNfr)) ? CONTROL_OK : 'control-red-elsewhere';
  }
  if (failed.some((t) => t.nfr === LOAD_SAFETY)) return 'load-not-delivered';
  if (exitCode === 0) return failed.length ? 'run-error' : 'thresholds-ok';
  return failed.some(isNfr) ? 'thresholds-failed' : 'run-error';
}
