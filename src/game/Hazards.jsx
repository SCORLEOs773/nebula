import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame, playTransmissions, emergencyRetreat } from "./store";
import { shipPose } from "./save";
import { SYSTEM, starPos } from "./systemGen";
import { hazardTransmissions } from "./lore";
import { hazardLevel, damagePerSecond, SURFACE } from "./hazardMath";

// How hard each kind of star burns
const POWER = { M: 0.5, K: 0.8, G: 1, F: 1.3, A: 1.8 };

// Every body in this system that can hurt the ship: every star, black hole and neutron star.
const _p = {
  x: 0,
  y: 0,
  z: 0,
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  },
};
export function hazardBodies(t) {
  if (!SYSTEM.stars) {
    const cls = (SYSTEM.star.spectral || "G")[0];
    return [
      { x: 0, y: 0, z: 0, radius: SYSTEM.sunRadius, power: POWER[cls] || 1 },
    ];
  }
  return SYSTEM.stars.map((s) => {
    starPos(s, t, _p);
    return {
      x: _p.x,
      y: _p.y,
      z: _p.z,
      radius: s.hazardRadius || s.radius,
      power: s.power || 1,
    };
  });
}

// Renders nothing. Watches how close the ship is to a star and applies heat damage.
export default function Hazards() {
  const hullF = useRef(100); // exact hull; the store only gets whole numbers
  const level = useRef(0);
  const quiet = useRef(0);
  const warned = useRef({ 1: false, 2: false });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const S = useGame.getState();
    if (S.phase !== "playing" || S.mode !== "flight" || S.jumping) return;
    // Follow outside changes: a loaded save or an emergency retreat
    if (Math.abs(hullF.current - S.hull) > 1.5) hullF.current = S.hull;

    let lvl = 0;
    let dps = 0;
    let lethal = false;
    if (S.settings.hazards) {
      const [x, y, z] = shipPose.pos;
      for (const b of hazardBodies(state.clock.elapsedTime)) {
        const rel = Math.hypot(x - b.x, y - b.y, z - b.z) / b.radius;
        lvl = Math.max(lvl, hazardLevel(rel));
        dps += damagePerSecond(rel, b.power);
        if (rel < SURFACE - 0.05) lethal = true;
      }
    }

    if (lvl !== level.current) {
      level.current = lvl;
      useGame.setState({ hazard: lvl ? { level: lvl } : null });
      if (lvl && !warned.current[lvl]) {
        warned.current[lvl] = true;
        playTransmissions(hazardTransmissions(lvl), 300);
      }
    }

    if (dps > 0) {
      hullF.current = Math.max(
        0,
        hullF.current - dps * (1 - 0.15 * (S.gear?.hull || 0)) * dt,
      );
      quiet.current = 0;
    } else {
      // Out of danger for a few seconds: the hull slowly repairs itself
      quiet.current += dt;
      if (quiet.current > 4 && hullF.current < 100)
        hullF.current = Math.min(100, hullF.current + 1.5 * dt);
    }
    if (lethal) hullF.current = 0;

    const shown = Math.round(hullF.current);
    if (shown !== S.hull) useGame.setState({ hull: shown });
    if (hullF.current <= 0) {
      hullF.current = 40;
      level.current = 0;
      emergencyRetreat();
    }
  });

  return null;
}
