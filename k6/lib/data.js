// Test data shared by every VU (one read-only copy in memory, SharedArray of k6/data); created in the init context.
// The data file holds no secret and no data of a real person; rows are request bodies of the journey.
import { SharedArray } from 'k6/data';

export const RESTRICTIONS = new SharedArray('restrictions', function () {
  return JSON.parse(open('../data/restrictions.json'));
});

/** Row for iteration n (round robin, so every row is used the same number of times). */
export function restrictionsFor(n) {
  return RESTRICTIONS[n % RESTRICTIONS.length];
}
