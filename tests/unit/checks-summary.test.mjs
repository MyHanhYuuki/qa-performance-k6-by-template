// Unit tests of k6/lib/checks.js (checks read the body) and k6/lib/summary.js (no token in what is written).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pizzaOk, pizzaVegetarianOk, pizzaId, pizzaByIdOk, ingredientsOk, quotesOk } from '../../k6/lib/checks.js';
import { makeSummary, stripSecrets, counts, thresholdResults } from '../../k6/lib/summary.js';

const res = (status, body) => ({ status, body: typeof body === 'string' ? body : JSON.stringify(body) });
const PIZZA = { pizza: { id: 42, name: 'Fiery Bistro', dough: { ID: 1, name: 'Thin', caloriesPerSlice: 100 }, ingredients: [{ ID: 3, name: 'Tomato' }], tool: 'Knife' }, calories: 900, vegetarian: true };

test('pizza check passes only a 200 with a complete pizza', () => {
  assert.equal(pizzaOk(res(200, PIZZA)), true);
  assert.equal(pizzaOk(res(500, PIZZA)), false);
  assert.equal(pizzaOk(res(200, {})), false);
  assert.equal(pizzaOk(res(200, '')), false);
  assert.equal(pizzaOk(res(200, 'not json')), false);
  assert.equal(pizzaOk(res(200, { pizza: { ...PIZZA.pizza, ingredients: [] } })), false);
  assert.equal(pizzaOk(res(200, { pizza: { ...PIZZA.pizza, id: 0 } })), false);
  assert.equal(pizzaOk(res(200, { pizza: { ...PIZZA.pizza, name: '' } })), false);
  assert.equal(pizzaOk(null), false);
});

test('vegetarian check applies only when the restriction asks for it', () => {
  assert.equal(pizzaVegetarianOk(res(200, { ...PIZZA, vegetarian: false }), {}), true);
  assert.equal(pizzaVegetarianOk(res(200, { ...PIZZA, vegetarian: false }), { mustBeVegetarian: true }), false);
  assert.equal(pizzaVegetarianOk(res(200, PIZZA), { mustBeVegetarian: true }), true);
});

test('background and canary checks', () => {
  assert.equal(pizzaId(res(200, PIZZA)), 42);
  assert.equal(pizzaId(res(401, PIZZA)), null);
  assert.equal(pizzaByIdOk(res(200, PIZZA.pizza), 42), true);
  assert.equal(pizzaByIdOk(res(200, PIZZA.pizza), 43), false);
  assert.equal(pizzaByIdOk(res(404, ''), 42), false);
  assert.equal(ingredientsOk(res(200, { ingredients: [{ name: 'x' }] })), true);
  assert.equal(ingredientsOk(res(200, { ingredients: [] })), false);
  assert.equal(quotesOk(res(200, { quotes: ['a'] })), true);
  assert.equal(quotesOk(res(200, { quotes: [] })), false);
  assert.equal(quotesOk(res(503, { quotes: ['a'] })), false);
});

const DATA = {
  setup_data: { token: 'abcdef0123456789' },
  state: { testRunDurationMs: 30500 },
  options: { note: 'Authorization: Token abcdef0123456789' },
  metrics: {
    iterations: { type: 'counter', contains: 'default', values: { count: 600, rate: 20 } },
    http_reqs: { type: 'counter', contains: 'default', values: { count: 1802 } },
    vus_max: { type: 'gauge', contains: 'default', values: { value: 12, min: 12, max: 12 } },
    'http_req_duration{journey:pizza}': {
      type: 'trend', contains: 'time', values: { avg: 70.1, med: 65.6, 'p(90)': 99, 'p(95)': 109.2, max: 122, min: 40 },
      thresholds: { 'p(95)<300': { ok: true } },
    },
    'checks{journey:pizza}': { type: 'rate', contains: 'default', values: { rate: 1 }, thresholds: { 'rate>0.99': { ok: true } } },
    'http_req_failed{scenario:canary}': { type: 'rate', contains: 'default', values: { rate: 0 }, thresholds: { 'rate<0.1': { ok: false } } },
  },
};

test('summary removes setup_data and masks auth headers (red case: the token never reaches a file)', () => {
  const out = makeSummary(DATA, { runId: 'run-1', trace: { 'http_req_duration{journey:pizza} p(95)<300': 'NFR-1' } });
  for (const v of Object.values(out)) {
    assert.doesNotMatch(v, /abcdef0123456789/);
    assert.doesNotMatch(v, /setup_data/);
  }
  assert.equal(DATA.setup_data.token, 'abcdef0123456789', 'input is not modified');
  assert.deepEqual(Object.keys(out).sort(), ['/out/summary.json', '/out/summary.md', 'stdout']);
  assert.equal(stripSecrets({ a: ['Bearer xyz'] }).a[0], 'Bearer <đã che>');
});

test('summary counts: dropped_iterations absent from the k6 summary counts as 0', () => {
  assert.deepEqual(counts(DATA), { iterations: 600, http_reqs: 1802, dropped_iterations: 0, vus_max: 12 });
  assert.equal(counts({ metrics: { dropped_iterations: { values: { count: 7 } } } }).dropped_iterations, 7);
  const main = counts({ metrics: { 'iterations{scenario:load}': { values: { count: 580 } }, iterations: { values: { count: 610 } } } }, 'load');
  assert.deepEqual([main.iterations, main.main_iterations, main.main_dropped_iterations], [610, 580, 0]);
  assert.deepEqual(thresholdResults({ metrics: { 'iterations{scenario:load}': { values: {}, thresholds: {} } } }), [], 'report-only sub-metric is not a threshold');
});

test('summary lists every threshold with its NFR, canary named, and the Markdown shows failures', () => {
  const t = thresholdResults(DATA, { 'http_req_duration{journey:pizza} p(95)<300': 'NFR-1' });
  assert.deepEqual(t.map((x) => [x.key, x.ok, x.nfr]), [
    ['checks{journey:pizza}', true, null],
    ['http_req_duration{journey:pizza}', true, 'NFR-1'],
    ['http_req_failed{scenario:canary}', false, 'canary'],
  ]);
  const out = makeSummary(DATA, { outDir: '/x/', runId: 'run-1' });
  assert.match(out['/x/summary.md'], /\| `http_req_failed\{scenario:canary\}` \| `rate<0.1` \| hỏng \| canary \|/);
  assert.match(out['/x/summary.md'], /có ngưỡng hỏng \(2\/3 ngưỡng đạt\)/);
  assert.match(out.stdout, /dropped=0 thresholds=2\/3 hỏng: http_req_failed\{scenario:canary\} rate<0.1/);
});
