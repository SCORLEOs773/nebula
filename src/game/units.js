// Scale and units. The 3D scene is built in "world units". This file turns them into
// numbers a person can believe. Nothing here moves anything: it only changes what we SAY.
//
// Planets and stars use the astronomical scale: 1 unit = 150,000 km, so 1 AU is about 1,000 units
// and Vesper's planets sit between 1.1 and 4.7 AU. Small things (wrecks, asteroids, the
// surface) keep using metres where they already do.
export const KM_PER_UNIT = 150000;
export const AU_KM = 149597870.7;
export const C_KM_S = 299792.458;

// The jump drive will not spool this deep inside a star's gravity well
export const JUMP_CLEARANCE = 1200; // units, about 1.2 AU

const group = (n) => Math.round(n).toLocaleString("en-US");

export function formatDistance(units) {
  const km = Math.max(0, units) * KM_PER_UNIT;
  if (km < 1e6) return `${group(Math.round(km / 1000) * 1000)} km`;
  if (km < 2e7) return `${(km / 1e6).toFixed(1)} million km`;
  const au = km / AU_KM;
  return `${au.toFixed(au < 10 ? 2 : 1)} AU`;
}

// Speed in multiples of light speed. 120 units per second is about 60 c.
export const speedInC = (unitsPerSec) => (unitsPerSec * KM_PER_UNIT) / C_KM_S;
export function formatC(unitsPerSec) {
  const c = speedInC(unitsPerSec);
  return c < 10 ? c.toFixed(1) : String(Math.round(c));
}
export const formatSpeed = (unitsPerSec) => `${formatC(unitsPerSec)} c`;

export const formatLY = (ly) => `${ly.toFixed(1)} ly`;

// What a world's radius would really be. The 3D planets are drawn far larger than this
// so they can be seen at all, which is why the scan log quotes this number instead.
const RADIUS_KM = {
  rocky: [2800, 7000],
  desert: [3500, 8000],
  ocean: [5000, 9500],
  ice: [3000, 7000],
  volcanic: [3000, 6500],
  gas: [45000, 75000],
  icegiant: [20000, 35000],
};
export function planetRadiusKm(p) {
  const [lo, hi] = RADIUS_KM[p.type] || [3000, 8000];
  const f = (Math.imul(Math.abs(p.seed) | 0, 2654435761) >>> 0) / 4294967296;
  return Math.round((lo + f * (hi - lo)) / 10) * 10;
}
