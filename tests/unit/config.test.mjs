// Unit tests of k6/lib/config.js: target guard, load shapes, thresholds only from approved NFR rows, canary.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  targetKey, parseTargets, assertTarget, parseDuration, parseVus, buildScenario, buildThresholds, nfrThreshold,
  loadRun, plannedIterations, SHAPES, NFR_HEADER, SCN_HEADER, CANARY_THRESHOLDS, LOAD_TOLERANCE, LOAD_SAFETY,
} from '../../k6/lib/config.js';
import { targetKey as nodeTargetKey } from '../../scripts/check-target.mjs';

const NFR = `${NFR_HEADER}
NFR-1,pizza,http_req_duration,p(95),<300,ms,load;soak,giả định của người duyệt,yes
NFR-2,pizza,checks,rate,>99,%,*,giả định của người duyệt,yes
NFR-3,*,http_req_failed,rate,<1,%,*,giả định của người duyệt,yes
NFR-4,pizza,http_req_duration,p(99),<1,s,load,giả định của người duyệt,no
NFR-5,*,dropped_iterations,count,<1,count,load,giả định của người duyệt,yes
`;
const SCN = `${SCN_HEADER}
SCN-01,smoke,constant-vus,,30s,1,NFR-2;NFR-3,smoke
SCN-02,load,constant-arrival-rate,20,2m,10/50,NFR-1;NFR-2;NFR-3;NFR-5,baseline
SCN-03,load,constant-arrival-rate,20,2m,10/50,NFR-4,chưa duyệt
SCN-04,stress,ramping-arrival-rate,100,5m,20/200,NFR-1,load_type không khớp
SCN-05,ci,constant-arrival-rate,5,2m,5,NFR-2,quá dài cho ci
`;
const TARGETS = JSON.stringify({ targets: [{ origin: 'http://qp-app:3333' }, { origin: 'http://127.0.0.1:3333' }], loopbackAliases: true });
const nfrRows = (await import('../../k6/lib/config.js')).parseNfr(NFR);
const scnRows = (await import('../../k6/lib/config.js')).parseScenarios(SCN);
const row = (id) => scnRows.find((r) => r.id === id);

test('targetKey matches the rule of scripts/check-target.mjs on every sample URL', () => {
  const urls = ['http://localhost:3333/x', 'http://127.0.0.1:3333', 'https://example.com', 'https://example.com:443/a?b',
    'ws://qp-app:3333/ws', 'http://[::1]:8080/', 'ftp://example.com', 'not a url', 'HTTP://QP-APP:3333/', 'http://user@host:81/'];
  for (const u of urls) assert.equal(targetKey(u), nodeTargetKey(u), u);
});

test('assertTarget blocks a host outside qa-targets.json and an empty list', () => {
  const cfg = parseTargets(TARGETS);
  assert.doesNotThrow(() => assertTarget('http://qp-app:3333/api/pizza', cfg));
  assert.doesNotThrow(() => assertTarget('http://localhost:3333/', cfg));
  assert.throws(() => assertTarget('https://quickpizza.example.com/', cfg), /ngoài danh sách/);
  assert.throws(() => assertTarget('http://qp-app:3334/', cfg), /ngoài danh sách/);
  assert.throws(() => assertTarget('http://qp-app:3333/', parseTargets('{"targets":[]}')), /trống/);
  assert.throws(() => parseTargets('{"targets":[{"origin":"qp-app"}]}'), /sai dạng/);
});

test('durations and vus', () => {
  assert.equal(parseDuration('90s'), 90);
  assert.equal(parseDuration('1h30m'), 5400);
  assert.equal(parseDuration('2m'), 120);
  assert.throws(() => parseDuration('2 minutes'));
  assert.throws(() => parseDuration(''));
  assert.deepEqual(parseVus('10/50'), { pre: 10, max: 50 });
  assert.deepEqual(parseVus('5'), { pre: 5, max: 5 });
  assert.throws(() => parseVus('50/10'));
});

test('each shape builds its executor; shape and executor must match the row', () => {
  assert.deepEqual(buildScenario(row('SCN-01'), 'smoke'), { executor: 'constant-vus', vus: 1, duration: '30s', exec: 'journey' });
  const load = buildScenario(row('SCN-02'), 'load');
  assert.equal(load.executor, 'constant-arrival-rate');
  assert.equal(load.rate, 20);
  assert.equal(load.preAllocatedVUs, 10);
  assert.equal(load.maxVUs, 50);
  assert.equal(plannedIterations(load), 2400);
  const stress = buildScenario(row('SCN-04'), 'stress');
  assert.equal(stress.executor, 'ramping-arrival-rate');
  assert.equal(stress.stages.reduce((a, s) => a + parseDuration(s.duration), 0), 300);
  const spike = buildScenario({ ...row('SCN-04'), shape: 'spike' }, 'spike');
  assert.equal(Math.max(...spike.stages.map((s) => s.target)), 100);
  assert.throws(() => buildScenario(row('SCN-02'), 'stress'), /lần chạy chọn SHAPE=stress/);
  assert.throws(() => buildScenario({ ...row('SCN-02'), executor: 'constant-vus' }, 'load'), /dùng executor constant-arrival-rate/);
  assert.throws(() => buildScenario(row('SCN-05'), 'ci'), /tối đa 60s/);
  assert.throws(() => buildScenario(row('SCN-02'), 'breakpoint'), /không có/);
  assert.deepEqual(Object.keys(SHAPES), ['smoke', 'load', 'stress', 'spike', 'soak', 'ci']);
});

test('NFR rows become k6 thresholds with unit conversion', () => {
  assert.deepEqual(nfrThreshold(nfrRows[0]), { key: 'http_req_duration{journey:pizza}', expr: 'p(95)<300', stat: 'p(95)' });
  assert.equal(nfrThreshold(nfrRows[1]).expr, 'rate>0.99');
  assert.equal(nfrThreshold(nfrRows[2]).key, 'http_req_failed');
  assert.equal(nfrThreshold(nfrRows[3]).expr, 'p(99)<1000');
  assert.equal(nfrThreshold(nfrRows[4]).expr, 'count<1');
  assert.throws(() => nfrThreshold({ ...nfrRows[0], unit: '%' }), /ms hay s/);
  assert.throws(() => nfrThreshold({ ...nfrRows[0], stat: 'rate' }), /Trend/);
  assert.throws(() => nfrThreshold({ ...nfrRows[0], threshold: '300' }), /sai dạng/);
  assert.throws(() => nfrThreshold({ ...nfrRows[0], stat: 'p(150)' }), /ngoài 0/);
  assert.throws(() => nfrThreshold({ ...nfrRows[0], metric: 'my_metric' }), /chưa hỗ trợ/);
});

test('thresholds come only from approved rows listed by the scenario, plus the canary', () => {
  const { thresholds, trace, trendStats } = buildThresholds(nfrRows, row('SCN-02'), 'load');
  assert.deepEqual(Object.keys(thresholds).sort(), ['checks{journey:pizza}', 'dropped_iterations', 'http_req_duration{journey:pizza}', 'http_req_failed', ...Object.keys(CANARY_THRESHOLDS)].sort());
  assert.equal(trace['http_req_duration{journey:pizza} p(95)<300'], 'NFR-1');
  assert.ok(trendStats.includes('p(95)'));
  assert.throws(() => buildThresholds(nfrRows, row('SCN-03'), 'load'), /NFR-4 chưa duyệt/);
  assert.throws(() => buildThresholds(nfrRows, row('SCN-04'), 'stress'), /không cho hình stress/);
  assert.throws(() => buildThresholds(nfrRows, { ...row('SCN-02'), nfr_ids: 'NFR-9' }, 'load'), /NFR-9 không có/);
  assert.deepEqual(Object.keys(buildThresholds(nfrRows, { ...row('SCN-02'), nfr_ids: '' }, 'load').thresholds).sort(), Object.keys(CANARY_THRESHOLDS).sort(), 'background scenario: canary only');
});

test('two NFR rows on the same key share one key (no duplicate key that k6 would drop)', () => {
  const rows = [nfrRows[0], { ...nfrRows[0], id: 'NFR-9', stat: 'med', threshold: '<100' }];
  const { thresholds, trace } = buildThresholds(rows, { id: 'SCN-09', nfr_ids: 'NFR-1;NFR-9' }, 'load');
  assert.deepEqual(thresholds['http_req_duration{journey:pizza}'], ['p(95)<300', 'med<100']);
  assert.equal(trace['http_req_duration{journey:pizza} med<100'], 'NFR-9');
});

test('canary thresholds stop the run early (abortOnFail + delayAbortEval) and cannot come from nfr.csv', () => {
  for (const v of Object.values(CANARY_THRESHOLDS)) for (const t of v) {
    assert.equal(t.abortOnFail, true);
    assert.match(t.delayAbortEval, /^\d+s$/);
  }
  const bad = [{ ...nfrRows[0], journey: 'x}{scenario:canary' }];
  assert.throws(() => buildThresholds(bad, { id: 'SCN-09', nfr_ids: 'NFR-1' }, 'load'), /canary/);
});

test('loadRun: canary runs as long as the main scenario; bad target refused before k6 starts', () => {
  const env = { BASE_URL: 'http://qp-app:3333/', SCN: 'SCN-02' };
  const run = loadRun({ env, targetsText: TARGETS, scenariosText: SCN, nfrText: NFR });
  assert.equal(run.baseUrl, 'http://qp-app:3333');
  assert.deepEqual(Object.keys(run.options.scenarios), ['load', 'canary']);
  assert.equal(run.options.scenarios.canary.duration, '120s');
  assert.equal(run.options.scenarios.canary.vus, 1);
  assert.equal(run.options.scenarios.canary.exec, 'canary');
  assert.deepEqual(run.options.thresholds['iterations{scenario:load}'], [], 'main scenario counts reported without the canary');
  const rep = loadRun({ env, targetsText: TARGETS, scenariosText: SCN, nfrText: NFR, report: ['http_req_duration{journey:background}'] });
  assert.deepEqual(rep.options.thresholds['http_req_duration{journey:background}'], []);
  assert.deepEqual(rep.options.thresholds['http_req_duration{journey:pizza}'], ['p(95)<300'], 'report never replaces an NFR threshold');
  assert.throws(() => loadRun({ env: { ...env, BASE_URL: 'https://quickpizza.example.com' }, targetsText: TARGETS, scenariosText: SCN, nfrText: NFR }), /ngoài danh sách/);
  assert.throws(() => loadRun({ env: { ...env, SCN: 'SCN-99' }, targetsText: TARGETS, scenariosText: SCN, nfrText: NFR }), /không có SCN-99/);
  assert.throws(() => loadRun({ env, targetsText: TARGETS, scenariosText: SCN, nfrText: NFR.replace('load_type', 'loadtype') }), /tiêu đề/);
  assert.throws(() => loadRun({ env: { ...env, SHAPE: 'stress' }, targetsText: TARGETS, scenariosText: SCN, nfrText: NFR }), /SHAPE=stress/);
});

test('loadRun: load safety threshold on dropped iterations of arrival-rate shapes, sample count in every Trend (R8B-02, 03)', () => {
  const env = { BASE_URL: 'http://qp-app:3333', SCN: 'SCN-02' };
  const run = loadRun({ env, targetsText: TARGETS, scenariosText: SCN, nfrText: NFR });
  assert.deepEqual([run.plannedIterations, run.plannedSeconds], [2400, 120]);
  assert.deepEqual(run.options.thresholds['dropped_iterations{scenario:load}'], [`count<=${Math.floor(2400 * LOAD_TOLERANCE.dropped)}`]);
  assert.equal(run.trace['dropped_iterations{scenario:load} count<=24'], LOAD_SAFETY);
  assert.ok(run.options.summaryTrendStats.includes('count'));
  const smoke = loadRun({ env: { ...env, SCN: 'SCN-01' }, targetsText: TARGETS, scenariosText: SCN, nfrText: NFR });
  assert.deepEqual(smoke.options.thresholds['dropped_iterations{scenario:smoke}'], [], 'constant-vus plans no iteration count');
  assert.throws(() => nfrThreshold({ id: 'NFR-9', journey: 'pizza', metric: 'dropped_iterations', stat: 'count', threshold: '<1', unit: 'count' }), /chỉ mang tag scenario/);
  assert.throws(() => nfrThreshold({ id: 'NFR-9', journey: '', metric: 'checks', stat: 'rate', threshold: '>99', unit: '%' }), /journey trống/);
});
