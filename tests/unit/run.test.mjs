// Unit tests of scripts/run-k6.mjs (arguments), scripts/lib/docker.mjs, scripts/lib/run-record.mjs, scripts/build-slo.mjs,
// scripts/check-target.mjs. No Docker, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, faultEnv, faultRules } from '../../scripts/run-k6.mjs';
import { composeImages, isPinned, parseStatsLine, summarizeStats, mib, sampleStats, statsCoverage, dockerAsync } from '../../scripts/lib/docker.mjs';
import { runId, exitMeaning, promHistogram, histDelta, extractK6, outcome, measured, sampleCount } from '../../scripts/lib/run-record.mjs';
import { sloRows, sloMarkdown, excludeRun } from '../../scripts/build-slo.mjs';
import { isAllowed, loadTargets } from '../../scripts/check-target.mjs';
import { parseNfr, parseScenarios, NFR_HEADER, SCN_HEADER, LOAD_SAFETY } from '../../k6/lib/config.js';

const STARTER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('run-k6 arguments: exactly one of --official / --draft; fault from scenario notes; control needs a fault; official fault needs --control', () => {
  const ok = parseArgs(['f1', '--scn=SCN-02', '--official', '--role=baseline']);
  assert.deepEqual([ok.errors, ok.role], [[], 'baseline']);
  assert.equal(parseArgs(['f1', '--scn=SCN-02', '--official']).role, 'official');
  assert.equal(parseArgs(['f1', '--scn=SCN-02', '--draft']).role, 'draft');
  assert.match(parseArgs(['f1', '--scn=SCN-02']).errors.join(), /đúng một/);
  assert.match(parseArgs(['f1', '--scn=SCN-02', '--official', '--draft']).errors.join(), /đúng một/);
  assert.match(parseArgs(['f1', '--official']).errors.join(), /--scn/);
  assert.match(parseArgs(['--scn=SCN-02', '--official']).errors.join(), /feature/);
  const c = parseArgs(['f1', '--scn=SCN-02', '--official', '--control=NFR-1', '--app-env=QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST=500ms']);
  assert.deepEqual([c.errors, c.role, c.appEnv], [[], 'control', { QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST: '500ms' }]);
  assert.equal(faultRules({ official: true, control: 'NFR-1', fault: {} }).includes('--control cần'), true);
  assert.match(faultRules({ official: true, control: null, fault: { QUICKPIZZA_DELAY_X: '1s' } }), /--control=NFR-n/);
  assert.equal(faultRules({ official: false, control: null, fault: { QUICKPIZZA_DELAY_X: '1s' } }), null);
  assert.equal(faultRules({ official: true, control: 'NFR-1', fault: { QUICKPIZZA_DELAY_X: '1s' } }), null);
  assert.deepEqual(faultEnv('ca đối chứng: QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST=500ms; QUICKPIZZA_DB=x, ghi chú'), { QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST: '500ms' });
  assert.match(parseArgs(['f1', '--scn=SCN-02', '--draft', '--app-env=QUICKPIZZA_DB=x']).errors.join(), /làm chậm/);
  assert.match(parseArgs(['f1', '--scn=SCN-02', '--official', '--control=NFR-1', '--role=baseline', '--app-env=QUICKPIZZA_DELAY_X=1s']).errors.join(), /vai riêng/);
  assert.match(parseArgs(['f1', '--scn=SCN-02', '--official', '--vus=99']).errors.join(), /lạ/);
});

test('docker-compose.yml of the starter pins every image by digest; unpinned is detected', () => {
  const images = composeImages(fs.readFileSync(path.join(STARTER, 'docker-compose.yml'), 'utf8'));
  assert.deepEqual(Object.keys(images).sort(), ['app', 'db', 'k6']);
  for (const ref of Object.values(images)) assert.ok(isPinned(ref), ref);
  assert.equal(isPinned('grafana/k6:2.4.0'), false);
  assert.deepEqual(composeImages('services:\n  k6:\n    image: grafana/k6:latest\nvolumes:\n  x:\n    image: no\n'), { k6: 'grafana/k6:latest' });
});

test('docker stats lines of the stream mode (control characters, units)', () => {
  const s = parseStatsLine('\x1b[2J\x1b[H{"BlockIO":"0B / 0B","CPUPerc":"25.80%","Container":"x","MemPerc":"2.3%","MemUsage":"11.62MiB / 512MiB","Name":"qp-app","NetIO":"1kB / 2kB","PIDs":"9"}', 5);
  assert.deepEqual(s, { t: 5, name: 'qp-app', cpu_pct: 25.8, mem_mib: 11.62, mem_limit_mib: 512 });
  assert.equal(parseStatsLine('NAME CPU %'), null);
  assert.equal(mib('7.544GiB'), 7725.06);
  assert.equal(mib('900kB'), 0.88);
  const sum = summarizeStats([{ name: 'a', cpu_pct: 10, mem_mib: 5 }, { name: 'a', cpu_pct: 30, mem_mib: 7 }, { name: 'a', cpu_pct: 20, mem_mib: 6 }]);
  assert.deepEqual(sum.a, { samples: 3, cpu_pct: { min: 10, median: 20, max: 30 }, mem_mib_max: 7 });
});

test('run id, k6 exit codes', () => {
  assert.equal(runId(new Date('2026-12-23T10:15:00.123Z')), 'run-20261223T101500Z');
  assert.equal(exitMeaning(99), 'thresholds-have-failed');
  assert.equal(exitMeaning(107), 'script-exception');
  assert.match(exitMeaning(255), /k6-error/);
});

test('server histogram delta of one route (Prometheus text)', () => {
  const m = 'quickpizza_server_http_request_duration_seconds';
  const text = (n, s) => [
    `# TYPE ${m} histogram`,
    `${m}_bucket{method="POST",path="/api/pizza",status="200",le="0.1"} ${n - 1}`,
    `${m}_bucket{method="POST",path="/api/pizza",status="200",le="+Inf"} ${n}`,
    `${m}_sum{method="POST",path="/api/pizza",status="200"} ${s}`,
    `${m}_count{method="POST",path="/api/pizza",status="200"} ${n}`,
    `${m}_count{method="GET",path="/api/quotes",status="200"} 99`,
  ].join('\n');
  const d = histDelta(promHistogram(text(10, 0.5), m, '/api/pizza'), promHistogram(text(610, 39.5), m, '/api/pizza'));
  assert.deepEqual([d.count, d.sum_s, d.mean_ms, d.buckets['+Inf']], [600, 39, 65, 600]);
  assert.equal(histDelta({ count: 0, sum: 0, buckets: {} }, { count: 0, sum: 0, buckets: {} }).mean_ms, null);
});

const SUMMARY = (ok) => ({
  state: { testRunDurationMs: 30000 },
  metrics: {
    iterations: { type: 'counter', values: { count: 600 } },
    http_reqs: { type: 'counter', values: { count: 1801 } },
    'http_req_duration{journey:pizza}': { type: 'trend', contains: 'time', values: { count: 600, 'p(95)': ok ? 109.23456 : 616 }, thresholds: { 'p(95)<300': { ok } } },
    'checks{journey:pizza}': { type: 'rate', values: { rate: 1, passes: 1200, fails: 0 }, thresholds: { 'rate>0.99': { ok: true } } },
  },
});
const TRACE = { 'http_req_duration{journey:pizza} p(95)<300': 'NFR-1', 'checks{journey:pizza} rate>0.99': 'NFR-2', 'dropped_iterations{scenario:load} count<=12': LOAD_SAFETY };

test('run record facts: measured value and samples of each threshold, missing dropped_iterations = 0', () => {
  const k = extractK6(SUMMARY(true), TRACE);
  assert.deepEqual(k.counts, { iterations: 600, http_reqs: 1801, dropped_iterations: 0, vus_max: 0 });
  assert.deepEqual(k.thresholds.map((t) => [t.nfr, t.ok, t.value, t.samples]), [['NFR-2', true, 1, 1200], ['NFR-1', true, 109.2346, 600]]);
  assert.equal(measured({ metrics: {} }, 'dropped_iterations', 'count<1'), null);
  assert.equal(measured({ metrics: { dropped_iterations: { values: {} } } }, 'dropped_iterations', 'count<1'), 0);
  assert.equal(sampleCount({ metrics: { 'checks{journey:pizzza}': { type: 'rate', values: { rate: 0, passes: 0, fails: 0 } } } }, 'checks{journey:pizzza}'), 0);
  assert.equal(sampleCount({ metrics: { dropped_iterations: { type: 'counter', values: { count: 0 } } } }, 'dropped_iterations'), null, 'a counter of 0 is a value, not "no samples"');
});

const th = (nfr, ok, samples = 100) => ({ key: `k-${nfr}`, expr: 'e', ok, nfr, samples });

test('outcome: a control run counts only when k6 exits 99 on the target NFR', () => {
  const red = extractK6(SUMMARY(false), TRACE).thresholds;
  const green = extractK6(SUMMARY(true), TRACE).thresholds;
  assert.equal(outcome({ exitCode: 0, thresholds: green }), 'thresholds-ok');
  assert.equal(outcome({ exitCode: 99, thresholds: red }), 'thresholds-failed');
  assert.equal(outcome({ exitCode: 99, thresholds: red, controlNfr: 'NFR-1' }), 'control-red-on-target');
  assert.equal(outcome({ exitCode: 99, thresholds: red, controlNfr: 'NFR-2' }), 'control-red-elsewhere');
  assert.equal(outcome({ exitCode: 0, thresholds: green, controlNfr: 'NFR-1' }), 'control-not-red');
  assert.equal(outcome({ exitCode: 107, thresholds: [th('NFR-1', false)], controlNfr: 'NFR-1' }), 'run-error');
  assert.equal(outcome({ exitCode: 255, thresholds: [] }), 'run-error');
});

test('outcome red cases (R8B-01, 02, 03): no summary, canary abort, load not delivered, threshold on 0 samples', () => {
  assert.equal(outcome({ exitCode: 0, thresholds: [], hasSummary: false }), 'run-error', 'k6 exit 0 without summary.json is not thresholds-ok');
  assert.equal(outcome({ exitCode: 105, thresholds: [th('NFR-1', true)] }), 'run-error');
  assert.equal(outcome({ exitCode: 99, thresholds: [th('NFR-1', true), th('canary', false)] }), 'canary-abort', 'canary stopped the run, NFR still ok');
  assert.equal(outcome({ exitCode: 99, thresholds: [th('NFR-1', true), th(LOAD_SAFETY, false)] }), 'load-not-delivered');
  assert.equal(outcome({ exitCode: 0, thresholds: [th('NFR-2', true, 0)] }), 'empty-metric', 'checks{journey:pizzza} rate>0.99 passes with 0 samples in k6');
  assert.equal(outcome({ exitCode: 99, thresholds: [th('NFR-1', false), th(LOAD_SAFETY, false)], controlNfr: 'NFR-1' }), 'control-red-on-target', 'a slowdown that also drops iterations still proves the oracle');
});

test('docker stats keep streaming while docker wait runs (R8B-04): fake child over the pipe buffer, timestamps on arrival', async () => {
  // 600 lines of about 260 bytes (about 150 KB, over the pipe buffer) written over 1.2 to 2 s (timer resolution); docker wait lasts 3 s.
  const line = JSON.stringify({ CPUPerc: '25.80%', MemUsage: '11.62MiB / 512MiB', Name: 'qp-app', Pad: 'x'.repeat(180) });
  const emitter = `let i=0;const t=setInterval(()=>{for(let k=0;k<5;k++)process.stdout.write(${JSON.stringify(line)}+'\\n');if(++i===120)clearInterval(t)},10)`;
  const start = Date.now();
  const sampler = sampleStats([], { cmd: process.execPath, args: ['-e', emitter] });
  const waited = await dockerAsync(['-e', 'setTimeout(()=>process.stdout.write("0\\n"),3000)'], { cmd: process.execPath });
  const samples = sampler.stop();
  assert.deepEqual([waited.code, waited.stdout.trim()], [0, '0']);
  assert.equal(samples.length, 600);
  const cov = statsCoverage(samples, start, Date.now());
  assert.ok(samples[samples.length - 1].t - samples[0].t >= 800, `timestamps spread over the run: ${samples[samples.length - 1].t - samples[0].t} ms`);
  // Coverage depends on runner timer speed (a shared CI runner gave about 40 %); the blocking bug shows up as all samples sharing one timestamp, which the spread check above catches.
  assert.ok(cov['qp-app'].coverage_pct > 0, `coverage ${cov['qp-app'].coverage_pct}%`);
  assert.equal((await dockerAsync(['-e', 'setTimeout(()=>{},5000)'], { cmd: process.execPath, timeoutMs: 200 })).code, 3, 'timeout');
});

const NFR = parseNfr(`${NFR_HEADER}
NFR-1,pizza,http_req_duration,p(95),<300,ms,load,giả định,yes
NFR-2,pizza,checks,rate,>99,%,*,giả định,yes
NFR-3,*,http_req_failed,rate,<1,%,*,giả định,no
NFR-4,*,dropped_iterations,count,<1,count,load,giả định,yes
`);
const SCN = parseScenarios(`${SCN_HEADER}
SCN-01,smoke,constant-vus,,30s,1,NFR-2,smoke
SCN-02,load,constant-arrival-rate,20,2m,10/50,NFR-1;NFR-2;NFR-4,baseline
SCN-03,load,constant-arrival-rate,10,30s,2/2,NFR-1;NFR-2;NFR-4,ca đối chứng QUICKPIZZA_DELAY_X=500ms
`);
const T1 = (ok, value, samples = 2400) => ({ key: 'http_req_duration{journey:pizza}', expr: 'p(95)<300', ok, value, nfr: 'NFR-1', samples });
const T2 = (ok, value = 1, samples = 4800) => ({ key: 'checks{journey:pizza}', expr: 'rate>0.99', ok, value, nfr: 'NFR-2', samples });
const T4 = (ok, value = 0) => ({ key: 'dropped_iterations', expr: 'count<1', ok, value, nfr: 'NFR-4', samples: null });
/** A valid official record; o overrides any field. */
const rec = (id, role, ok, value, o = {}) => {
  const control = role === 'control';
  return {
    run_id: id, mode: 'official', role, dirty: false, code_hash: 'c1',
    images: { app: { ref: 'app@sha256:1', local_digests: ['app@sha256:1'] } }, limits: { 'qp-app': { cpus: 2, memory_mib: 512 } },
    scenario: { id: control ? 'SCN-03' : 'SCN-02', shape: 'load' },
    planned: { iterations: control ? 300 : 2400, seconds: control ? 30 : 120 }, actual: { main_iterations: control ? 300 : 2401, main_dropped_iterations: 0 },
    k6_duration_s: control ? 30.5 : 120.4, k6_exit_code: ok ? 0 : 99,
    outcome: control ? (ok ? 'control-not-red' : 'control-red-on-target') : ok ? 'thresholds-ok' : 'thresholds-failed',
    thresholds: [T1(ok, value), T2(true), T4(true)], ...o,
  };
};
const three = [rec('run-1', 'baseline', true, 100), rec('run-2', 'baseline', true, 120), rec('run-3', 'baseline', true, 110)];
const control = rec('run-9', 'control', false, 616);
const v = (runs, i = 0) => sloRows(NFR, SCN, runs)[i].verdict;

test('SLO table: N/A without runs (never counted as passed)', () => {
  const rows = sloRows(NFR, SCN, []);
  assert.deepEqual(rows.map((r) => r.verdict), ['N/A', 'N/A', 'N/A (chưa duyệt)', 'N/A']);
  assert.doesNotMatch(sloMarkdown('f1', rows, []), /100 ?%|đạt [1-9]/);
});

test('SLO table: đạt needs ≥ 3 passing runs AND a red control run of the NFR; min / median / max', () => {
  assert.equal(v(three), 'chưa đủ bằng chứng');
  const r = sloRows(NFR, SCN, [...three, control])[0];
  assert.deepEqual([r.verdict, r.baseline, r.control, r.official], ['đạt', '3 lần; 100 / 110 / 120', '1/1 đỏ', '-']);
  assert.equal(v([three[0], control]), 'chưa đủ bằng chứng');
  const md = sloMarkdown('f1', sloRows(NFR, SCN, [...three, control]), [...three, control]);
  assert.match(md, /NFR đã duyệt chưa có ca đối chứng đỏ\*\*: NFR-2, NFR-4/);
  assert.match(md, /\| run-1 \| baseline \| SCN-02 \| load \| 0 \| thresholds-ok \| 2401\/2400, bỏ 0 \| có \|/);
});

test('SLO table: one control run counts for every NFR whose threshold failed in it', () => {
  const both = rec('run-9', 'control', false, 616, { thresholds: [T1(false, 616), T2(true), T4(false, 40)] });
  const rows = sloRows(NFR, SCN, [...three, both]);
  assert.deepEqual([rows[0].verdict, rows[1].verdict, rows[3].verdict], ['đạt', 'chưa đủ bằng chứng', 'đạt']);
});

test('SLO table: failures in 1–2 runs are not concluded, in ≥ 3 runs the NFR fails', () => {
  assert.equal(v([rec('run-1', 'baseline', false, 400), three[1], three[2], control]), 'chưa kết luận');
  const bad = [rec('run-1', 'baseline', false, 400), rec('run-2', 'baseline', false, 420), rec('run-3', 'official', false, 410)];
  const row = sloRows(NFR, SCN, bad)[0];
  assert.equal(row.verdict, 'không đạt');
  assert.equal(row.official, '1 lần; 410 / 410 / 410');
});

test('SLO red case R8B-01: runs stopped by hand, script error, canary abort and a run-error control never make đạt', () => {
  const broken = [
    rec('run-1', 'baseline', true, 100, { k6_exit_code: 105, outcome: 'run-error' }),
    rec('run-2', 'baseline', true, 100, { k6_exit_code: 107, outcome: 'run-error' }),
    rec('run-3', 'baseline', true, 100, { k6_exit_code: 99, outcome: 'canary-abort' }),
  ];
  assert.equal(v([...broken, control]), 'N/A');
  const errControl = rec('run-9', 'control', false, 616, { k6_exit_code: 107, outcome: 'run-error' });
  assert.equal(v([...three, errControl]), 'chưa đủ bằng chứng', 'a control that ended in run-error is not red');
  const md = sloMarkdown('f1', sloRows(NFR, SCN, [...broken, control]), [...broken, control]);
  assert.match(md, /3 lần không tính/);
  assert.match(md, /kết cục canary-abort/);
});

test('SLO red case R8B-02: load not delivered, early stop and smoke runs never score an NFR', () => {
  const quarter = three.map((r) => ({ ...r, actual: { main_iterations: 300, main_dropped_iterations: 900 } }));
  assert.equal(v([...quarter, control]), 'N/A');
  const dropped = three.map((r) => ({ ...r, actual: { main_iterations: 2400, main_dropped_iterations: 30 } }));
  assert.equal(v([...dropped, control]), 'N/A', '30 dropped > 1 % of 2400');
  const short = three.map((r) => ({ ...r, k6_duration_s: 40 }));
  assert.equal(v([...short, control]), 'N/A');
  const smoke = three.map((r) => ({ ...r, scenario: { id: 'SCN-01', shape: 'smoke' }, planned: { iterations: null, seconds: 30 }, k6_duration_s: 30.2 }));
  const ctrl2 = rec('run-9', 'control', false, 616, { thresholds: [T1(false, 616), T2(false, 0.5), T4(true)] });
  assert.equal(v([...smoke, ctrl2], 1), 'N/A', 'NFR-2 (load_type *) cannot pass from smoke runs');
  assert.match(sloMarkdown('f1', sloRows(NFR, SCN, quarter), quarter), /tải thiếu: 300\/2400 iteration/);
});

test('SLO red case R8B-03: a threshold measured on 0 samples never scores', () => {
  const empty = three.map((r) => ({ ...r, thresholds: [T1(true, 0, 0), T2(true), T4(true)] }));
  assert.equal(v([...empty, control]), 'N/A');
});

test('SLO red case R8B-07: different fingerprints and a dirty tree are not mixed', () => {
  const hashes = three.map((r, i) => ({ ...r, code_hash: `c${i + 1}` }));
  assert.equal(v([...hashes, rec('run-9', 'control', false, 616, { code_hash: 'c3' })]), 'chưa đủ bằng chứng', 'only the newest baseline group counts');
  assert.equal(sloRows(NFR, SCN, hashes)[0].baseline, '1 lần; 110 / 110 / 110');
  const dirty = three.map((r) => ({ ...r, dirty: true }));
  assert.equal(v([...dirty, control]), 'N/A');
  const limits = [three[0], three[1], { ...three[2], limits: { 'qp-app': { cpus: 4, memory_mib: 512 } } }];
  assert.equal(v([...limits, control]), 'chưa đủ bằng chứng', 'newest baseline has other limits: the two older runs and the control do not count');
  const md = sloMarkdown('f1', sloRows(NFR, SCN, hashes), hashes);
  assert.match(md, /khác dấu vân tay của run-3/);
});

test('SLO: a run excluded with a label stays listed with its reason; labels are limited', () => {
  const ex = [...three, rec('run-4', 'baseline', false, 900, { excluded: { label: 'generator-saturated', reason: 'CPU qp-k6 98 %' } }), control];
  assert.equal(v(ex), 'đạt');
  assert.match(sloMarkdown('f1', sloRows(NFR, SCN, ex), ex), /loại \(generator-saturated\): CPU qp-k6 98 %/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-slo-'));
  try {
    fs.mkdirSync(path.join(dir, 'run-results'));
    fs.writeFileSync(path.join(dir, 'run-results', 'run-20261224T100000Z.json'), JSON.stringify(three[0]));
    assert.throws(() => excludeRun(dir, 'run-20261224T100000Z', 'threshold-breach', 'x'), /--label/);
    assert.throws(() => excludeRun(dir, 'run-20261224T100000Z', 'env-issue', ''), /--reason/);
    assert.throws(() => excludeRun(dir, 'run-x', 'env-issue', 'x'), /không có/);
    assert.deepEqual(excludeRun(dir, 'run-20261224T100000Z', 'env-issue', 'ảnh khác digest'), { label: 'env-issue', reason: 'ảnh khác digest' });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('check-target.mjs of the starter allows the two QuickPizza targets only', () => {
  const cfg = loadTargets(STARTER, {});
  assert.equal(isAllowed('http://qp-app:3333/api/pizza', cfg), true);
  assert.equal(isAllowed('http://localhost:3333/metrics', cfg), true);
  assert.equal(isAllowed('https://quickpizza.example.com/', cfg), false);
  assert.equal(isAllowed('http://127.0.0.1:5432/', cfg), false);
  assert.throws(() => loadTargets(STARTER, { QA_ALLOWED_TARGETS: 'qp-app' }), /sai dạng/);
});
