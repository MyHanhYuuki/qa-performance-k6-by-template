// Checks that read the response body, not only the status code: a fast 200 with an empty or wrong body must fail.
// Plain functions without any k6 import (unit-tested with node --test); the journey passes them to check() of k6 and
// nfr.csv holds a threshold on `checks`, because a failed check alone never changes the exit code of k6.
// Fields follow the API of the system under test (example: QuickPizza 0.15.32, quickpizza-openapi.yaml).

function body(r) {
  try {
    return JSON.parse(r.body);
  } catch (e) {
    return null;
  }
}

const nonEmptyArray = (x) => Array.isArray(x) && x.length > 0;

/** POST /api/pizza: 200 with a pizza that has an id, a name, a dough and at least one ingredient. */
export function pizzaOk(r) {
  if (!r || r.status !== 200) return false;
  const b = body(r);
  const p = b && b.pizza;
  return !!p && Number.isInteger(p.id) && p.id > 0 && typeof p.name === 'string' && p.name.length > 0
    && !!p.dough && typeof p.dough.name === 'string' && nonEmptyArray(p.ingredients);
}

/** POST /api/pizza with mustBeVegetarian: the answer says vegetarian. */
export function pizzaVegetarianOk(r, restrictions) {
  if (!restrictions || !restrictions.mustBeVegetarian) return true;
  const b = body(r);
  return !!b && b.vegetarian === true;
}

/** Id of the pizza in a POST /api/pizza answer, or null. */
export function pizzaId(r) {
  const b = r && r.status === 200 ? body(r) : null;
  return b && b.pizza && Number.isInteger(b.pizza.id) ? b.pizza.id : null;
}

/** GET /api/pizza/{id}: 200 with the same id. */
export function pizzaByIdOk(r, id) {
  if (!r || r.status !== 200) return false;
  const b = body(r);
  return !!b && b.id === id;
}

/** GET /api/ingredients/{type}: 200 with a non-empty list. */
export function ingredientsOk(r) {
  if (!r || r.status !== 200) return false;
  const b = body(r);
  return !!b && nonEmptyArray(b.ingredients);
}

/** GET /api/quotes (canary): 200 with a non-empty list. */
export function quotesOk(r) {
  if (!r || r.status !== 200) return false;
  const b = body(r);
  return !!b && nonEmptyArray(b.quotes);
}
