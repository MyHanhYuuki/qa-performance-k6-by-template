// End-of-test summary written by the journey's handleSummary(): JSON + Markdown files and one stdout line.
// Self-written on purpose: the summary helper of jslib is downloaded at run time, and a run sends nothing outside the
// approved targets. Values returned by setup() (the token) are removed before anything is written.
// Plain functions without any k6 import (unit-tested with node --test).

const TOKEN_RE = /(Token|Bearer)\s+[^\s"']+/g;

/** Deep copy of the k6 summary without setup_data / teardown_data; strings that look like an auth header are masked. */
export function stripSecrets(data) {
  const copy = JSON.parse(JSON.stringify(data || {}));
  delete copy.setup_data;
  delete copy.teardown_data;
  const walk = (x) => {
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === 'object') {
      for (const k of Object.keys(x)) x[k] = walk(x[k]);
      return x;
    }
    return typeof x === 'string' ? x.replace(TOKEN_RE, '$1 <đã che>') : x;
  };
  return walk(copy);
}

const num = (v, d = 1) => (typeof v === 'number' && isFinite(v) ? Number(v.toFixed(d)) : null);
const count = (m, name) => (m[name] && m[name].values && typeof m[name].values.count === 'number' ? m[name].values.count : 0);

/**
 * Counts of the run; a metric that k6 leaves out (dropped_iterations when none is dropped) counts as 0.
 * main: name of the main scenario; its own counts leave out the canary (sub-metrics reported by config.js).
 */
export function counts(data, main) {
  const m = (data && data.metrics) || {};
  const own = main ? {
    main_iterations: count(m, `iterations{scenario:${main}}`),
    main_http_reqs: count(m, `http_reqs{scenario:${main}}`),
    main_dropped_iterations: count(m, `dropped_iterations{scenario:${main}}`),
  } : {};
  return {
    iterations: count(m, 'iterations'),
    http_reqs: count(m, 'http_reqs'),
    dropped_iterations: count(m, 'dropped_iterations'),
    ...own,
    vus_max: m.vus_max && m.vus_max.values ? m.vus_max.values.max || m.vus_max.values.value || 0 : 0,
  };
}

/** Every threshold of the run: [{ key, expr, ok, nfr }] (nfr from the trace of config.js; canary: "canary"). */
export function thresholdResults(data, trace = {}) {
  const res = [];
  const m = (data && data.metrics) || {};
  for (const key of Object.keys(m).sort()) {
    const th = m[key].thresholds;
    if (!th || !Object.keys(th).length) continue;
    for (const expr of Object.keys(th)) res.push({ key, expr, ok: th[expr].ok === true, nfr: trace[`${key} ${expr}`] || (key.indexOf('scenario:canary') >= 0 ? 'canary' : null) });
  }
  return res;
}

function markdown(data, opts) {
  const m = data.metrics || {};
  const c = counts(data, opts.main);
  const ths = thresholdResults(data, opts.trace);
  const lines = [
    `# Tóm tắt lần chạy k6 ${opts.runId || ''}`.trim(),
    '',
    'Bản tóm tắt do k6/lib/summary.js sinh lúc kết thúc lần chạy; số đo đầy đủ ở file JSON cùng tên.',
    '',
    `- **Kết quả**: ${ths.filter((t) => !t.ok).length ? 'có ngưỡng hỏng' : 'mọi ngưỡng đạt'} (${ths.filter((t) => t.ok).length}/${ths.length} ngưỡng đạt)`,
    `- **Số đo**: ${c.iterations} iteration, ${c.http_reqs} request, ${c.dropped_iterations} iteration bị bỏ, tối đa ${c.vus_max} VU${opts.main ? ` (kịch bản chính: ${c.main_iterations} iteration, ${c.main_http_reqs} request)` : ''}`,
    `- **Thời lượng**: ${num(((data.state && data.state.testRunDurationMs) || 0) / 1000)} s`,
    '',
    '## Ngưỡng',
    '',
    '| Metric | Ngưỡng | Kết quả | NFR |',
    '|---|---|---|---|',
    ...ths.map((t) => `| \`${t.key}\` | \`${t.expr}\` | ${t.ok ? 'đạt' : 'hỏng'} | ${t.nfr || '-'} |`),
    '',
    '## Thời gian (ms)',
    '',
    '| Metric | avg | med | p(90) | p(95) | max |',
    '|---|---|---|---|---|---|',
  ];
  for (const key of Object.keys(m).sort()) {
    if (m[key].type !== 'trend' || !/^(http_req_duration|iteration_duration)(\{|$)/.test(key)) continue;
    const v = m[key].values || {};
    lines.push(`| \`${key}\` | ${num(v.avg)} | ${num(v.med)} | ${num(v['p(90)'])} | ${num(v['p(95)'])} | ${num(v.max)} |`);
  }
  return `${lines.join('\n')}\n`;
}

/** Map for handleSummary(): `<outDir>/summary.json`, `<outDir>/summary.md`, stdout. opts: { outDir, runId, trace, main }. */
export function makeSummary(data, opts = {}) {
  const clean = stripSecrets(data);
  const dir = (opts.outDir || '/out').replace(/\/+$/, '');
  const c = counts(clean, opts.main);
  const ths = thresholdResults(clean, opts.trace);
  const failed = ths.filter((t) => !t.ok).map((t) => `${t.key} ${t.expr}`);
  return {
    [`${dir}/summary.json`]: JSON.stringify(clean, null, 2),
    [`${dir}/summary.md`]: markdown(clean, opts),
    stdout: `k6 ${opts.runId || ''}: iterations=${c.iterations} reqs=${c.http_reqs} dropped=${c.dropped_iterations} thresholds=${ths.length - failed.length}/${ths.length}${failed.length ? ` hỏng: ${failed.join('; ')}` : ''}\n`,
  };
}
