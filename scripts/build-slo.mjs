#!/usr/bin/env node
// SLO table of a feature, generated from the tables and the official runs: NFR -> scenarios -> runs -> min / median / max
// -> verdict. Writes qa-runs/<feature>/slo.md; CI rebuilds it and compares with the committed file.
// Usage:
//   npm run slo -- <feature>      (no argument: every folder of qa-runs/ with an nfr.csv that has rows)
//   npm run slo -- <feature> --exclude=run-<UTC> --label=<nhãn> --reason="<lý do>"   (marks one run as not counted)
// Columns: baseline runs (role baseline), control runs (role control: fault injected, must fail the NFR), other official
// runs (role official: stress, spike, soak, rerun). Values are the measured value of the NFR threshold in each run.
// A run scores NFRs only when it is valid (tooling-performance-k6.md section 4, build-slo):
//   - outcome thresholds-ok / thresholds-failed (control run: control-red-on-target); run-error, empty-metric,
//     canary-abort, load-not-delivered never score;
//   - shape other than smoke and ci (they prove the script and the gate, not an NFR);
//   - the main scenario ran ≥ 95 % of the planned iterations, dropped ≤ 1 %, and k6 ran the planned duration;
//   - clean working tree (dirty false), not excluded with a label (generator-saturated, env-issue, script-issue,
//     data-issue) through --exclude;
//   - same environment fingerprint (code_hash, image digests, container limits) as the newest valid baseline run.
//   A threshold measured on 0 samples never scores. Every run not counted is listed with its reason in slo.md.
// Verdict of an NFR (pipeline-performance-k6.md, rule on repeated runs), on valid runs only:
//   N/A                       no valid baseline / official run scores it (never counted as passed)
//   đạt                       ≥ 3 runs, every run meets the threshold, and a valid control run failed this NFR's threshold
//   chưa đủ bằng chứng        every run meets it, but fewer than 3 runs or no red control run
//   không đạt                 the threshold failed in ≥ 3 runs
//   chưa kết luận             the threshold failed in 1 or 2 runs (rerun before calling it a bug)
// One control run counts for every NFR whose threshold failed in it (a slowdown can fail latency and dropped iterations).
// Only records with mode "official" are read; drafts never reach qa-runs/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseNfr, parseScenarios, listIds, nfrThreshold, LOAD_TOLERANCE } from '../k6/lib/config.js';
import { SCORED_OUTCOMES, CONTROL_OK } from './lib/run-record.mjs';

export const EXCLUDE_LABELS = ['generator-saturated', 'env-issue', 'script-issue', 'data-issue'];
const NOT_SCORING_SHAPES = ['smoke', 'ci'];

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const fmt = (v) => (v === null || v === undefined ? '-' : Number.isInteger(v) ? String(v) : String(Number(v.toFixed(3))));
const spread = (vals) => (vals.length ? `${vals.length} lần; ${fmt(Math.min(...vals))} / ${fmt(median(vals))} / ${fmt(Math.max(...vals))}` : '-');

/** Runs of a feature folder (official records only), sorted by run id. */
export function loadRuns(dir) {
  const rr = path.join(dir, 'run-results');
  if (!fs.existsSync(rr)) return [];
  return fs.readdirSync(rr).filter((f) => /^run-.*\.json$/.test(f)).sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(rr, f), 'utf8'))).filter((r) => r.mode === 'official');
}

/** Environment fingerprint of a run (PF-07): code hash, image references and local digests, container limits. */
export function fingerprint(r) {
  const images = Object.fromEntries(Object.entries(r.images ?? {}).sort().map(([k, v]) => [k, [v?.ref ?? null, ...[...(v?.local_digests ?? [])].sort()]]));
  const limits = Object.fromEntries(Object.entries(r.limits ?? {}).sort().map(([k, v]) => [k, v ? [v.cpus ?? null, v.memory_mib ?? null] : null]));
  return JSON.stringify({ code: r.code_hash ?? null, images, limits });
}

/** Reason a run cannot count (fingerprint aside), or null. */
export function runProblem(r) {
  if (r.excluded) return `loại (${r.excluded.label}): ${r.excluded.reason}`;
  if (r.dirty === true) return 'cây làm việc bẩn (dirty)';
  if (r.role === 'control') return r.outcome === CONTROL_OK ? null : `kết cục ${r.outcome}`;
  if (!SCORED_OUTCOMES.includes(r.outcome)) return `kết cục ${r.outcome}`;
  if (NOT_SCORING_SHAPES.includes(r.scenario?.shape)) return `hình ${r.scenario.shape} không chấm NFR`;
  const planned = r.planned?.iterations, a = r.actual ?? {};
  if (typeof planned === 'number' && planned > 0) {
    if (!((a.main_iterations ?? 0) >= planned * (1 - LOAD_TOLERANCE.iterations))) return `tải thiếu: ${a.main_iterations ?? 0}/${planned} iteration`;
    if ((a.main_dropped_iterations ?? 0) > Math.floor(planned * LOAD_TOLERANCE.dropped)) return `bỏ ${a.main_dropped_iterations} iteration`;
  }
  if (typeof r.planned?.seconds === 'number' && !(r.k6_duration_s >= r.planned.seconds - 1)) return `dừng sớm: ${r.k6_duration_s}/${r.planned.seconds} s`;
  return null;
}

/** Validity of every run: Map run_id -> reason it does not count (null = counts). */
export function runValidity(runs) {
  const res = new Map(runs.map((r) => [r.run_id, runProblem(r)]));
  const ok = runs.filter((r) => res.get(r.run_id) === null);
  const ref = [...ok].reverse().find((r) => r.role === 'baseline') ?? [...ok].reverse().find((r) => r.role !== 'control') ?? null;
  if (ref) for (const r of ok) if (fingerprint(r) !== fingerprint(ref)) res.set(r.run_id, `khác dấu vân tay của ${ref.run_id}`);
  return res;
}

/** Rows of the SLO table: one per NFR. */
export function sloRows(nfr, scenarios, runs, validity = runValidity(runs)) {
  return nfr.map((n) => {
    const scns = scenarios.filter((s) => listIds(s.nfr_ids).includes(n.id)).map((s) => s.id);
    let key = null, expr = null;
    try { ({ key, expr } = nfrThreshold(n)); } catch { /* bad row: check-k6 reports it */ }
    const hits = (role) => runs.filter((r) => r.role === role && scns.includes(r.scenario?.id) && validity.get(r.run_id) === null).map((r) => {
      const t = (r.thresholds ?? []).find((x) => x.key === key && x.expr === expr);
      return t && t.samples !== 0 ? { run: r.run_id, ok: t.ok, value: t.value } : null;
    }).filter(Boolean);
    const baseline = hits('baseline'), official = hits('official'), control = hits('control');
    const scored = [...baseline, ...official];
    const fails = scored.filter((x) => !x.ok).length;
    const redControl = control.filter((x) => !x.ok).length;
    let verdict;
    if (String(n.approved).toLowerCase() !== 'yes') verdict = 'N/A (chưa duyệt)';
    else if (!scored.length) verdict = 'N/A';
    else if (fails >= 3) verdict = 'không đạt';
    else if (fails > 0) verdict = 'chưa kết luận';
    else if (scored.length >= 3 && redControl > 0) verdict = 'đạt';
    else verdict = 'chưa đủ bằng chứng';
    const values = (xs) => xs.map((x) => x.value).filter((v) => typeof v === 'number');
    return { id: n.id, journey: n.journey, approved: String(n.approved).toLowerCase() === 'yes', threshold: key ? `${key} ${expr}` : `${n.metric} ${n.stat} ${n.threshold}`, scns, baseline: spread(values(baseline)), control: control.length ? `${redControl}/${control.length} đỏ` : '-', redControl, official: spread(values(official)), fails, runs: scored.length, verdict };
  });
}

const load = (r) => (r.planned?.iterations ? `${r.actual?.main_iterations ?? '-'}/${r.planned.iterations}, bỏ ${r.actual?.main_dropped_iterations ?? '-'}` : '-');

export function sloMarkdown(feature, rows, runs, validity = runValidity(runs)) {
  const by = (v) => rows.filter((r) => r.verdict === v).length;
  const na = rows.filter((r) => r.verdict.startsWith('N/A')).length;
  const notCounted = runs.filter((r) => validity.get(r.run_id) !== null);
  const noControl = rows.filter((r) => r.approved && !r.redControl).map((r) => r.id);
  const lines = [
    `# Bảng SLO của feature ${feature}`,
    '',
    'Bảng sinh bởi scripts/build-slo.mjs từ nfr.csv, scenarios.csv và các lần chạy chính thức trong run-results/; không sửa tay.',
    '',
    `- **Kết quả**: đạt ${by('đạt')}, không đạt ${by('không đạt')}, chưa kết luận ${by('chưa kết luận')}, chưa đủ bằng chứng ${by('chưa đủ bằng chứng')}, N/A ${na} (trên ${rows.length} NFR)`,
    `- **Nguồn**: ${runs.length} lần chạy chính thức${runs.length ? ` (${runs[0].run_id} → ${runs[runs.length - 1].run_id})` : ''}, ${runs.length - notCounted.length} lần tính vào kết luận, ${notCounted.length} lần không tính (lý do ở bảng "Lần chạy")`,
    `- **NFR đã duyệt chưa có ca đối chứng đỏ**: ${noControl.length ? noControl.join(', ') : 'không có'}`,
    '- **Cách đọc**: giá trị là số đo của chính biểu thức ngưỡng (ms cho thời gian, tỉ lệ 0–1 cho rate); ô "n lần; min / trung vị / max"',
    '',
    '## Bảng SLO',
    '',
    '| NFR | Hành trình | Ngưỡng | Kịch bản | Baseline | Đối chứng | Chính thức khác | Kết luận |',
    '|---|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.id} | ${r.journey} | \`${r.threshold}\` | ${r.scns.join(', ') || '-'} | ${r.baseline} | ${r.control} | ${r.official} | ${r.verdict} |`),
    '',
    '## Lần chạy',
    '',
    '| Lần chạy | Vai | Kịch bản | Hình | Mã thoát k6 | Kết cục | Iteration thật / kế hoạch | Tính vào kết luận |',
    '|---|---|---|---|---|---|---|---|',
    ...runs.map((r) => `| ${r.run_id} | ${r.role} | ${r.scenario?.id ?? '-'} | ${r.scenario?.shape ?? '-'} | ${r.k6_exit_code} | ${r.outcome} | ${load(r)} | ${validity.get(r.run_id) ?? 'có'} |`),
  ];
  return `${lines.join('\n')}\n`;
}

export function buildSlo(dir, feature) {
  const nfr = parseNfr(fs.readFileSync(path.join(dir, 'nfr.csv'), 'utf8'));
  const scn = fs.existsSync(path.join(dir, 'scenarios.csv')) ? parseScenarios(fs.readFileSync(path.join(dir, 'scenarios.csv'), 'utf8')) : [];
  const runs = loadRuns(dir);
  const validity = runValidity(runs);
  return sloMarkdown(feature, sloRows(nfr, scn, runs, validity), runs, validity);
}

/** --exclude: writes { label, reason } into one official run record; the run stays listed in slo.md with that reason. */
export function excludeRun(dir, runIdArg, label, reason) {
  const f = path.join(dir, 'run-results', `${runIdArg}.json`);
  if (!/^run-[0-9TZ]+$/.test(runIdArg) || !fs.existsSync(f)) throw new Error(`không có run-results/${runIdArg}.json`);
  if (!EXCLUDE_LABELS.includes(label)) throw new Error(`--label phải là một trong ${EXCLUDE_LABELS.join(', ')} (threshold-breach, spec-gap là kết quả, không loại được)`);
  if (!String(reason || '').trim()) throw new Error('--reason trống: ghi lý do loại, có số đo (vd CPU qp-k6 95 %)');
  const r = JSON.parse(fs.readFileSync(f, 'utf8'));
  r.excluded = { label, reason: String(reason).trim() };
  fs.writeFileSync(f, `${JSON.stringify(r, null, 2)}\n`);
  return JSON.parse(fs.readFileSync(f, 'utf8')).excluded;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve('qa-runs');
  const args = process.argv.slice(2);
  const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const arg = args.find((a) => !a.startsWith('--'));
  if (arg && !fs.existsSync(path.join(root, arg, 'nfr.csv'))) { console.error(`Không có qa-runs/${arg}/nfr.csv`); process.exit(2); }
  if (opt('exclude')) {
    if (!arg) { console.error('--exclude cần tên feature'); process.exit(2); }
    try { excludeRun(path.join(root, arg), opt('exclude'), opt('label'), opt('reason')); } catch (e) { console.error(`build-slo: ${e.message}`); process.exit(2); }
    console.log(`qa-runs/${arg}/run-results/${opt('exclude')}.json: không tính (${opt('label')})`);
  }
  const hasRows = (d) => { try { return parseNfr(fs.readFileSync(path.join(root, d, 'nfr.csv'), 'utf8')).length > 0; } catch { return true; } };
  const all = arg ? [arg] : fs.existsSync(root) ? fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'nfr.csv'))) : [];
  const features = all.filter(hasRows);
  for (const f of all.filter((d) => !features.includes(d))) console.log(`qa-runs/${f}: nfr.csv chưa có NFR, không ghi slo.md`);
  for (const f of features) {
    const out = path.join(root, f, 'slo.md');
    fs.writeFileSync(out, buildSlo(path.join(root, f), f));
    const first = fs.readFileSync(out, 'utf8').split('\n').find((l) => l.startsWith('- **Kết quả**'));
    console.log(`qa-runs/${f}/slo.md: ${first ? first.replace('- **Kết quả**: ', '') : 'đã ghi'}`);
  }
  if (!all.length) console.log('build-slo: chưa có feature nào có nfr.csv');
}
