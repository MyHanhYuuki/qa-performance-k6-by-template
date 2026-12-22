// Journey "pizza recommendation" (example system: QuickPizza 0.15.32). One file for every load shape: SHAPE selects the
// shape, the numbers come from qa-runs/<feature>/scenarios.csv, the thresholds from approved rows of nfr.csv
// (k6/lib/config.js). Started by scripts/run-k6.mjs inside Docker with the project mounted at /work, never by hand
// against another host.
// Scored: POST /api/pizza (tag journey:pizza). Background reads, not scored by any NFR unless nfr.csv says so:
// GET /api/pizza/{id}, GET /api/ingredients/{type} (tag journey:background). Canary: GET /api/quotes, 1 VU.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import { loadRun } from '../lib/config.js';
import { pizzaOk, pizzaVegetarianOk, pizzaId, pizzaByIdOk, ingredientsOk, quotesOk } from '../lib/checks.js';
import { restrictionsFor } from '../lib/data.js';
import { makeSummary } from '../lib/summary.js';

const FEATURE = __ENV.FEATURE;
if (!FEATURE || !/^[A-Za-z0-9._-]+$/.test(FEATURE)) throw new Error('Thiếu hay sai biến FEATURE (tên thư mục qa-runs/<feature>)');

// Thirds of the main scenario's progress: p95 of POST /api/pizza per third shows a slow degradation in a long run (soak,
// Q12). Reported only, never an NFR threshold.
const PHASES = ['early', 'mid', 'late'];
function phaseNow() {
  const p = exec.scenario.progress;
  return p < 1 / 3 ? PHASES[0] : p < 2 / 3 ? PHASES[1] : PHASES[2];
}

const run = loadRun({
  env: __ENV,
  targetsText: open('../../qa-targets.json'),
  scenariosText: open(`../../qa-runs/${FEATURE}/scenarios.csv`),
  nfrText: open(`../../qa-runs/${FEATURE}/nfr.csv`),
  report: ['http_req_duration{journey:pizza}', 'http_req_duration{journey:background}', 'checks{journey:pizza}', 'checks{journey:background}',
    ...PHASES.map((p) => `http_req_duration{journey:pizza,phase:${p}}`)],
});
const BASE = run.baseUrl;
const INGREDIENT_TYPES = ['olive_oil', 'tomato', 'mozzarella', 'topping'];
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = run.options;

/** A new user per run: real registration and login, no secret stored in the project. */
export function setup() {
  const suffix = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const username = `perf-${suffix}`;
  const password = `pw-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
  const params = { headers: JSON_HEADERS, tags: { journey: 'setup' } };
  const created = http.post(`${BASE}/api/users`, JSON.stringify({ username, password }), params);
  if (created.status !== 201) throw new Error(`setup: tạo người dùng trả HTTP ${created.status}`);
  const login = http.post(`${BASE}/api/users/token/login`, JSON.stringify({ username, password }), params);
  const token = login.status === 200 ? login.json('token') : null;
  if (typeof token !== 'string' || token.length !== 16) throw new Error(`setup: đăng nhập trả HTTP ${login.status}, không có token 16 ký tự`);
  return { token };
}

export function journey(data) {
  const auth = { 'Content-Type': 'application/json', Authorization: `Token ${data.token}` };
  const restrictions = restrictionsFor(__ITER + __VU);

  const res = http.post(`${BASE}/api/pizza`, JSON.stringify(restrictions), { headers: auth, tags: { journey: 'pizza', name: 'POST /api/pizza', phase: phaseNow() } });
  check(res, {
    'pizza: 200, có pizza đủ trường': (r) => pizzaOk(r),
    'pizza: đúng ràng buộc chay': (r) => pizzaVegetarianOk(r, restrictions),
  }, { journey: 'pizza' });

  const id = pizzaId(res);
  if (id !== null) {
    const byId = http.get(`${BASE}/api/pizza/${id}`, { headers: auth, tags: { journey: 'background', name: 'GET /api/pizza/{id}' } });
    check(byId, { 'background: đọc lại đúng pizza': (r) => pizzaByIdOk(r, id) }, { journey: 'background' });
  }
  const type = INGREDIENT_TYPES[__ITER % INGREDIENT_TYPES.length];
  const ing = http.get(`${BASE}/api/ingredients/${type}`, { headers: auth, tags: { journey: 'background', name: 'GET /api/ingredients/{type}' } });
  check(ing, { 'background: có danh sách nguyên liệu': (r) => ingredientsOk(r) }, { journey: 'background' });

  // Open model shapes set the pace by arrival rate; only the closed smoke shape waits between iterations.
  if (run.shape === 'smoke') sleep(1);
}

export function canary() {
  const res = http.get(`${BASE}/api/quotes`, { tags: { journey: 'canary', name: 'GET /api/quotes' } });
  check(res, { 'canary: có danh sách quotes': (r) => quotesOk(r) }, { journey: 'canary' });
  sleep(1);
}

export function handleSummary(data) {
  return makeSummary(data, { outDir: '/out', runId: __ENV.RUN_ID, trace: run.trace, main: run.shape });
}
