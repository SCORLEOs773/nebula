// How dangerous it is to be near a star. Distances are in multiples of the star's radius.
export const WARN = 3.4; // warning starts here
export const BURN = 2.3; // hull damage starts here
export const SURFACE = 1.05; // practically touching

// 0 = safe, 1 = warning, 2 = taking damage
export function hazardLevel(rel) {
  return rel < BURN ? 2 : rel < WARN ? 1 : 0;
}

// Hull percent lost per second. Gentle at the edge, brutal near the surface.
export function damagePerSecond(rel, power = 1) {
  if (rel >= BURN) return 0;
  const t = Math.min(1, (BURN - rel) / (BURN - SURFACE));
  return (1.5 + 23.5 * t * t) * power;
}
