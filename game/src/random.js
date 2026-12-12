// Seeded random generator (mulberry32) so a seed always builds the same maze run.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function seedFromQuery() {
  const params = new URLSearchParams(location.search);
  const raw = Number(params.get('seed'));
  return Number.isInteger(raw) && raw > 0 ? raw : 20261212;
}
