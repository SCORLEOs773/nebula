import * as THREE from "three";
import { PLANET_TYPES } from "./systemGen";

// ---- 3D value noise (seamless on a sphere) ----
function hash(x, y, z, s) {
  let h =
    Math.imul(x, 374761393) ^
    Math.imul(y, 668265263) ^
    Math.imul(z, 1274126177) ^
    Math.imul(s, 144665);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

function noise(x, y, z, s) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    zi = Math.floor(z);
  const fx = smooth(x - xi),
    fy = smooth(y - yi),
    fz = smooth(z - zi);
  return lerp(
    lerp(
      lerp(hash(xi, yi, zi, s), hash(xi + 1, yi, zi, s), fx),
      lerp(hash(xi, yi + 1, zi, s), hash(xi + 1, yi + 1, zi, s), fx),
      fy,
    ),
    lerp(
      lerp(hash(xi, yi, zi + 1, s), hash(xi + 1, yi, zi + 1, s), fx),
      lerp(hash(xi, yi + 1, zi + 1, s), hash(xi + 1, yi + 1, zi + 1, s), fx),
      fy,
    ),
    fz,
  );
}

function fbm(x, y, z, s, octaves = 5) {
  let v = 0,
    a = 0.5,
    f = 1;
  for (let i = 0; i < octaves; i++) {
    v += a * noise(x * f, y * f, z * f, s + i);
    f *= 2;
    a *= 0.5;
  }
  return v;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function paletteAt(stops, t) {
  t = Math.min(1, Math.max(0, t));
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      const k = (t - t0) / (t1 - t0 || 1);
      return [
        lerp(c0[0], c1[0], k),
        lerp(c0[1], c1[1], k),
        lerp(c0[2], c1[2], k),
      ];
    }
  }
  return [...stops[stops.length - 1][1]];
}

export function makePlanetTexture(planet) {
  const W = 512,
    H = 256;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(W, H);

  const def = PLANET_TYPES[planet.type];
  const stops = def.palette.map(([t, c]) => [t, hexToRgb(c)]);
  const s = planet.seed;
  const bands = 5 + (s % 5);
  const scale = 1.6 + (s % 3) * 0.4;

  for (let y = 0; y < H; y++) {
    const lat = (y / H - 0.5) * Math.PI;
    const cy = Math.cos(lat);
    const ny = Math.sin(lat);
    for (let x = 0; x < W; x++) {
      const lon = (x / W) * Math.PI * 2;
      const nx = cy * Math.cos(lon);
      const nz = cy * Math.sin(lon);

      let t;
      if (planet.giant) {
        const warp = fbm(nx * 2.5, ny * 2.5, nz * 2.5, s, 4);
        t = Math.sin((ny * bands + warp * 2.4) * Math.PI) * 0.5 + 0.5;
        t = t * 0.8 + fbm(nx * 5, ny * 12, nz * 5, s + 1, 3) * 0.25;
      } else {
        t = (fbm(nx * scale, ny * scale, nz * scale, s, 6) - 0.2) / 0.6;
      }

      let [r, g, b] = paletteAt(stops, t);

      if (def.caps) {
        const cap = 0.8 + noise(nx * 4, ny * 4, nz * 4, s + 3) * 0.14;
        if (Math.abs(ny) > cap) {
          r = 240;
          g = 245;
          b = 250;
        }
      }

      const d = 0.88 + fbm(nx * 20, ny * 20, nz * 20, s + 7, 2) * 0.24;
      const i = (y * W + x) * 4;
      img.data[i] = r * d;
      img.data[i + 1] = g * d;
      img.data[i + 2] = b * d;
      img.data[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
