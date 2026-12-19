import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SYSTEM, planetPos } from "./systemGen";
import { useGame, completeScan } from "./store";
import { useControls } from "./useControls";
import { lockOn, startScan, setScanProgress, stopScan } from "./audio";
import { SCANNER } from "./upgrades";
import { formatDistance } from "./units";

const STAR_RANGE = 12000; // the star is catalogued, so it can be targeted from far away
const _pos = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _v = new THREE.Vector3();

const formatDist = formatDistance; // AU and light units now

export default function Scanner() {
  const keys = useControls();
  const lockedId = useRef(null);
  const progress = useRef(0);
  const scanning = useRef(false);
  const lastPct = useRef(0);

  const stopScanning = () => {
    if (scanning.current) {
      scanning.current = false;
      stopScan();
    }
  };

  useFrame((state, dt) => {
    const S = useGame.getState();

    if (S.phase !== "playing" || S.mode !== "flight") {
      stopScanning();
      if (lockedId.current) {
        lockedId.current = null;
        progress.current = 0;
        useGame.setState({ lockedId: null, scanPct: 0 });
      }
      return;
    }

    const sc = SCANNER[S.upgrades.scanner];
    const cam = state.camera;
    cam.getWorldDirection(_fwd);

    // Find the planet under the crosshair
    let best = null;
    let bestDist = Infinity;
    for (const p of SYSTEM.scanTargets || SYSTEM.planets) {
      planetPos(p, state.clock.elapsedTime, _pos);
      _v.copy(_pos).sub(cam.position);
      const d = _v.length();
      const surf = d - p.radius;
      if (surf > sc.range) continue;
      const ang = Math.acos(THREE.MathUtils.clamp(_v.dot(_fwd) / d, -1, 1));
      const angR = Math.asin(Math.min(1, p.radius / d));
      if (ang < angR + 0.06 && surf < bestDist) {
        best = p;
        bestDist = surf;
      }
    }

    // The star: named from the start, no scan needed
    let starLock = false;
    if (!best) {
      _v.set(0, 0, 0).sub(cam.position);
      const d = _v.length();
      const surf = d - SYSTEM.sunRadius;
      const ang = Math.acos(THREE.MathUtils.clamp(_v.dot(_fwd) / d, -1, 1));
      const angR = Math.asin(Math.min(1, SYSTEM.sunRadius / d));
      if (surf < STAR_RANGE && ang < angR + 0.06) {
        starLock = true;
        bestDist = surf;
      }
    }

    const id = best ? best.id : starLock ? "star" : null;
    if (id !== lockedId.current) {
      stopScanning();
      lockedId.current = id;
      progress.current = 0;
      lastPct.current = 0;
      useGame.setState({ lockedId: id, scanPct: 0 });
      if (id) lockOn();
    }

    const el = document.getElementById("lock-dist");
    if (starLock) {
      if (el) el.textContent = formatDist(bestDist);
      stopScanning();
      return;
    }
    if (!best) return;
    if (el) el.textContent = formatDist(bestDist);

    const done = S.scanned[best.id];
    if (keys.current.KeyF && !done) {
      if (!scanning.current) {
        scanning.current = true;
        startScan();
      }
      progress.current = Math.min(1, progress.current + dt / sc.time);
      setScanProgress(progress.current);
    } else {
      stopScanning();
      progress.current = Math.max(0, progress.current - dt * 0.4);
    }

    const pct = Math.round(progress.current * 100);
    if (pct !== lastPct.current) {
      lastPct.current = pct;
      useGame.setState({ scanPct: pct });
    }

    if (progress.current >= 1 && !done) {
      stopScanning();
      completeScan(best);
      progress.current = 0;
    }
  });

  return null;
}
