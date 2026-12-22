// Unit tests of scripts/check-k6.mjs and scripts/check-docs.mjs: one red case per rule, on projects built in a temp folder.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkK6, topLevelKeys } from '../../scripts/check-k6.mjs';
import { checkDocs, gateIssues } from '../../scripts/check-docs.mjs';
import { NFR_HEADER, SCN_HEADER } from '../../k6/lib/config.js';

const STARTER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-check-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
let n = 0;

const NFR = `${NFR_HEADER}
NFR-1,pizza,http_req_duration,p(95),<300,ms,load,giả định của người duyệt,yes
NFR-2,pizza,checks,rate,>99,%,*,giả định của người duyệt,yes
NFR-3,*,http_req_failed,rate,<1,%,*,giả định của người duyệt,no
`;
const SCN = `${SCN_HEADER}
SCN-01,smoke,constant-vus,,30s,1,NFR-2,smoke
SCN-02,load,constant-arrival-rate,20,2m,10/50,NFR-1;NFR-2,baseline
`;

/** Copy of the starter (k6/, scripts/lib/stack.mjs, qa-targets.json) plus a feature, with overrides. */
function project(files = {}) {
  const root = path.join(tmp, `p${++n}`);
  fs.cpSync(path.join(STARTER, 'k6'), path.join(root, 'k6'), { recursive: true });
  fs.mkdirSync(path.join(root, 'scripts/lib'), { recursive: true });
  fs.copyFileSync(path.join(STARTER, 'scripts/lib/stack.mjs'), path.join(root, 'scripts/lib/stack.mjs'));
  fs.copyFileSync(path.join(STARTER, 'qa-targets.json'), path.join(root, 'qa-targets.json'));
  const all = { 'qa-runs/f1/nfr.csv': NFR, 'qa-runs/f1/scenarios.csv': SCN, 'qa-runs/f1/q-and-a.md': '# Hỏi đáp\n\n- **Chốt HITL #1**: 2026-12-24\n', ...files };
  for (const [f, t] of Object.entries(all)) {
    const p = path.join(root, f);
    if (t === null) { fs.rmSync(p, { force: true }); continue; }
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, t);
  }
  return root;
}
const only = (res, rule) => res.errors.filter((e) => e.startsWith(rule));

test('check-k6 is green on the starter with a valid feature', () => {
  const res = checkK6({ root: project() });
  assert.deepEqual(res.errors, []);
  assert.deepEqual(res.features, ['f1']);
});

test('check-k6 K6-1: duplicate threshold key in an object literal', () => {
  assert.deepEqual(topLevelKeys(`{ 'a{x:1}': ['p(95)<1'], b: [{ threshold: 'rate<1', abortOnFail: true }], "a{x:1}": [] }`), ['a{x:1}', 'b', 'a{x:1}']);
  const root = project({ 'k6/lib/extra.js': "export const T = { thresholds: { checks: ['rate>0.9'], 'checks': ['rate>0.99'] } };\n" });
  assert.equal(only(checkK6({ root }), 'K6-1').length, 1);
});

test('check-k6 K6-2: threshold written by hand in a journey', () => {
  const src = fs.readFileSync(path.join(STARTER, 'k6/journeys/pizza.js'), 'utf8');
  const root = project({ 'k6/journeys/pizza.js': src.replace('export const options = run.options;', "export const options = { ...run.options, thresholds: { http_req_duration: ['p(95)<5000'] } };") });
  assert.equal(only(checkK6({ root }), 'K6-2').length, 1);
  const root2 = project({ 'k6/journeys/pizza.js': src.replace('export const options = run.options;', "export const options = run.options;\noptions.thresholds['http_req_duration'] = ['p(95)<5000'];") });
  assert.equal(only(checkK6({ root: root2 }), 'K6-2').length, 1);
});

test('check-k6 K6-3: scenario scores an NFR that is not approved, missing, or for another load type', () => {
  for (const ids of ['NFR-3', 'NFR-9']) {
    const root = project({ 'qa-runs/f1/scenarios.csv': `${SCN_HEADER}\nSCN-01,smoke,constant-vus,,30s,1,NFR-2;${ids},x\n` });
    assert.equal(only(checkK6({ root }), 'K6-3').length, 1, ids);
  }
  const root = project({ 'qa-runs/f1/scenarios.csv': `${SCN_HEADER}\nSCN-01,smoke,constant-vus,,30s,1,NFR-1;NFR-2,NFR-1 chỉ cho load\n` });
  assert.match(only(checkK6({ root }), 'K6-3')[0], /không cho hình smoke/);
  const bad = project({ 'qa-runs/f1/scenarios.csv': `${SCN_HEADER}\nSCN-01,smoke,constant-arrival-rate,5,30s,1,NFR-2,executor sai\n` });
  assert.equal(only(checkK6({ root: bad }), 'K6-3').length, 1);
});

test('check-k6 K6-4: the journey calls check() but the scenario has no threshold on checks', () => {
  const root = project({ 'qa-runs/f1/scenarios.csv': `${SCN_HEADER}\nSCN-02,load,constant-arrival-rate,20,2m,10/50,NFR-1,không có NFR checks\n` });
  assert.equal(only(checkK6({ root }), 'K6-4').length, 1);
});

test('check-k6 K6-5: URL literal outside qa-targets.json', () => {
  const root = project({ 'k6/lib/extra.js': "export const URL_X = 'https://quickpizza.example/api';\n// comment https://docs.example/k6 is fine\n" });
  const e = only(checkK6({ root }), 'K6-5');
  assert.equal(e.length, 1);
  assert.match(e[0], /quickpizza\.example/);
  const root2 = project({ 'qa-targets.json': '{"targets":[]}' });
  assert.ok(only(checkK6({ root: root2 }), 'K6-5').length >= 1, 'empty list blocks the URLs of stack.mjs');
});

test('check-k6 K6-5 red cases (R8B-05): fixed host before ${…}, host built from an expression, request from another variable', () => {
  const src = fs.readFileSync(path.join(STARTER, 'k6/journeys/pizza.js'), 'utf8');
  const add = (line) => project({ 'k6/journeys/pizza.js': src.replace('export function canary() {', `export function canary() {\n  ${line}`) });
  const fixed = only(checkK6({ root: add('http.get(`https://quickpizza.example/api/pizza/${data.id}`);') }), 'K6-5');
  assert.equal(fixed.length, 1);
  assert.match(fixed[0], /quickpizza\.example/);
  assert.match(only(checkK6({ root: add('http.get(`http://${HOST}/api`);') }), 'K6-5').join(), /biểu thức/);
  assert.match(only(checkK6({ root: add('http.get(`${OTHER}/api/quotes`);') }), 'K6-5').join(), /OTHER/);
  assert.match(only(checkK6({ root: add("http.request('GET', `${evil}/x`);") }), 'K6-5').join(), /evil/);
  assert.deepEqual(only(checkK6({ root: add('http.get(`http://qp-app:3333/api/quotes?x=${data.id}`);') }), 'K6-5'), [], 'allowed host written out');
  assert.deepEqual(only(checkK6({ root: add('http.get(`${BASE}/api/quotes`);') }), 'K6-5'), []);
});

test('check-k6 K6-6 and K6-3 red cases (R8B-03): journey of nfr.csv not tagged in any journey, journey on a metric without the tag', () => {
  const typo = checkK6({ root: project({ 'qa-runs/f1/nfr.csv': NFR.replace('NFR-2,pizza,', 'NFR-2,pizzza,') }) });
  assert.equal(only(typo, 'K6-6').length, 1);
  assert.match(only(typo, 'K6-6')[0], /pizzza.*có: background, canary, pizza, setup/);
  const dropped = checkK6({ root: project({ 'qa-runs/f1/nfr.csv': `${NFR}NFR-4,pizza,dropped_iterations,count,<1,count,load,ngân sách,yes\n`, 'qa-runs/f1/scenarios.csv': SCN.replace('NFR-1;NFR-2,baseline', 'NFR-1;NFR-2;NFR-4,baseline') }) });
  assert.match(only(dropped, 'K6-3').join(), /chỉ mang tag scenario/);
});

test('check-k6 warns on an approved NFR that no scenario scores and on a background scenario', () => {
  const res = checkK6({ root: project({ 'qa-runs/f1/nfr.csv': `${NFR}NFR-4,*,http_req_failed,rate,<1,%,*,giả định,yes\n` }) });
  assert.equal(res.warns.length, 1);
  const bg = checkK6({ root: project({ 'qa-runs/f1/scenarios.csv': `${SCN}SCN-03,load,constant-arrival-rate,5,1m,5,,tải nền không chấm điểm\n` }) });
  assert.deepEqual([bg.errors, bg.warns.length], [[], 1], 'background row: warning, no K6-4 error');
});

const PRE = '# Pre-flight\n\nPhiếu kiểm trước lần chạy chính thức.\n\n- **Duyệt pre-flight**: HITL #2, 2026-12-24\n';
const GATES = { 'qa-runs/f1/q-and-a.md': '# Hỏi đáp\n\n- **Chốt HITL #1**: 2026-12-24\n', 'qa-runs/f1/workload-model.md': '# Mô hình tải\n\n- **Chốt HITL #2**: 2026-12-24\n' };
const RUN = (extra = {}) => JSON.stringify({ run_id: 'run-20261224T100000Z', mode: 'official', role: 'baseline', k6_exit_code: 0, ...extra });

test('check-docs is green on a valid feature', () => {
  const res = checkDocs({ root: project({ ...GATES, 'qa-runs/f1/pre-flight.md': PRE, 'qa-runs/f1/run-results/run-20261224T100000Z.json': RUN() }), feature: 'f1' });
  assert.deepEqual(res.errors, []);
});

test('check-docs 1, 3, 4: CRLF, header and columns, ids and approval values', () => {
  const r1 = checkDocs({ root: project({ 'qa-runs/f1/nfr.csv': NFR.replace(/\n/g, '\r\n') }), feature: 'f1' });
  assert.ok(r1.errors.some((e) => e.startsWith('1 ')));
  const r3 = checkDocs({ root: project({ 'qa-runs/f1/scenarios.csv': SCN.replace('nfr_ids,notes', 'nfr,notes') }), feature: 'f1' });
  assert.ok(r3.errors.some((e) => e.startsWith('3 ') && e.includes('tiêu đề')));
  const r3b = checkDocs({ root: project({ 'qa-runs/f1/nfr.csv': `${NFR}NFR-4,*,checks,rate,>99,%,*,nguồn,yes,thừa\n` }), feature: 'f1' });
  assert.ok(r3b.errors.some((e) => e.startsWith('3 ') && e.includes('hơn')));
  const r4 = checkDocs({ root: project({ 'qa-runs/f1/nfr.csv': `${NFR}NFR-1,*,checks,rate,>99,%,*,,ok\n`, 'qa-runs/f1/scenarios.csv': `${SCN}SCN-3,smoke,constant-vus,,30s,1,NFR-8,x\n` }), feature: 'f1' });
  for (const want of ['lặp', 'approved', 'nguồn', 'SCN-xx', 'NFR-8']) assert.ok(r4.errors.some((e) => e.startsWith('4 ') && e.includes(want)), want);
});

test('check-docs 5: a run record with setup_data, a token or a draft is refused', () => {
  for (const bad of [RUN({ setup_data: {} }), RUN({ note: 'Token abcdef0123456789' }), RUN({ mode: 'draft' }), RUN({ k6_exit_code: undefined })]) {
    const res = checkDocs({ root: project({ ...GATES, 'qa-runs/f1/pre-flight.md': PRE, 'qa-runs/f1/run-results/run-20261224T100000Z.json': bad }), feature: 'f1' });
    assert.ok(res.errors.some((e) => e.startsWith('5 ')), bad);
  }
});

test('check-docs 6: approved NFR without HITL #1, official run without HITL #2 or a filled pre-flight approval', () => {
  const r1 = checkDocs({ root: project({ ...GATES, 'qa-runs/f1/run-results/run-20261224T100000Z.json': RUN() }), feature: 'f1' });
  assert.ok(r1.errors.some((e) => e.startsWith('6 ') && e.includes('Duyệt pre-flight')));
  const r0 = checkDocs({ root: project({ 'qa-runs/f1/q-and-a.md': null, 'qa-runs/f1/pre-flight.md': PRE, 'qa-runs/f1/run-results/run-20261224T100000Z.json': RUN() }), feature: 'f1' });
  assert.ok(r0.errors.some((e) => e.startsWith('6 ') && e.includes('Chốt HITL #1')));
  assert.ok(r0.errors.some((e) => e.startsWith('6 ') && e.includes('Chốt HITL #2')));
  const r2 = checkDocs({ root: project({ ...GATES, 'qa-runs/f1/pre-flight.md': PRE.replace('HITL #2, 2026-12-24', '<HITL, ngày>'), 'qa-runs/f1/run-results/run-20261224T100000Z.json': RUN() }), feature: 'f1' });
  assert.ok(r2.errors.some((e) => e.startsWith('6 ') && e.includes('Duyệt pre-flight')));
});

test('check-docs 6 red cases (R8B-06): unfilled HITL #1 frame; pre-flight needed only for official runs other than smoke', () => {
  const frame = checkDocs({ root: project({ 'qa-runs/f1/q-and-a.md': '# Hỏi đáp\n\n- **Chốt HITL #1**: <ngày>, <người duyệt>\n' }), feature: 'f1' });
  assert.ok(frame.errors.some((e) => e.startsWith('6 ') && e.includes('Chốt HITL #1')), 'the unfilled frame line is not an approval');
  const mention = checkDocs({ root: project({ 'qa-runs/f1/q-and-a.md': '# Hỏi đáp\n\nChờ Chốt HITL #1 của người duyệt.\n' }), feature: 'f1' });
  assert.ok(mention.errors.some((e) => e.startsWith('6 ') && e.includes('Chốt HITL #1')), 'a mention is not the label');
  const smoke = checkDocs({ root: project({ ...GATES, 'qa-runs/f1/run-results/run-20261224T100000Z.json': RUN({ scenario: { id: 'SCN-01', shape: 'smoke' } }) }), feature: 'f1' });
  assert.deepEqual(smoke.errors, []);
  const root = project(GATES);
  assert.deepEqual(gateIssues({ root, feature: 'f1', hitl1: true, hitl2: true }), []);
  assert.match(gateIssues({ root, feature: 'f1', hitl1: true, hitl2: true, preflight: true }).join(), /Duyệt pre-flight/);
});

test('check-docs 2, 7, 11: broken link, privacy, step-bound placeholder (warning)', () => {
  // Built from pieces so this file holds no real-looking e-mail or machine path (kit checker K5).
  const email = ['someone', 'corp.io'].join('@');
  const machinePath = ['C:', 'Users', 'someone', 'file'].join('\\');
  const md = `# A\n\nMô tả.\n\n- [x](missing.md)\n- liên hệ ${email}\n- ${machinePath}\n- Giá trị chờ bước 3 mới biết.\n\n## Lịch sử thay đổi\n\n- chờ bước 3 (lịch sử được phép)\n`;
  const res = checkDocs({ root: project({ 'qa-runs/f1/workload-model.md': md }), feature: 'f1' });
  assert.ok(res.errors.some((e) => e.startsWith('2 ')));
  assert.equal(res.errors.filter((e) => e.startsWith('7 ')).length, 2);
  assert.equal(res.warns.filter((w) => w.startsWith('11 ')).length, 1);
  const ok = checkDocs({ root: project({ 'qa-runs/f1/workload-model.md': '# A\n\n- user@example.com\n' }), feature: 'f1' });
  assert.deepEqual(ok.errors, []);
});
