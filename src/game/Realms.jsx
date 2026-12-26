// The other worlds: meteors, lightning, eruptions, gas, magnets, dark, mirages, floating loot,
// a sea creature and singing vaults. Each planet type has one rule.
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame, playTransmissions, addResources } from "./store";
import { biomeTransmissions } from "./lore";
import { biome } from "./Biomes";
import { mulberry32 } from "./rng";
import { pickupChime, boomSound, hitSound, chime } from "./audio";

// strike: things fall on you. zone: areas that affect you. loot: things to collect. vault: a tune to repeat.
const REALMS = {
  rocky: { strike: "#ffb060", every: 2.5 },
  storm: { strike: "#bfe0ff", every: 1.6 },
  volcanic: { strike: "#ff5a20", every: 2 },
  magma: { strike: "#ff3000", every: 1.3 },
  toxic: { zone: "#8aff40", hurts: 3 },
  ironcore: { zone: "#ff6070", pull: 5 },
  rusted: { zone: "#d08040", noJet: true, loot: "#c87840" },
  dwarf: { loot: "#d8d8e8", lift: 22 },
  carbon: { loot: "#e8ffff" },
  salt: { loot: "#fff0c0", mirage: true },
  obsidian: { loot: "#ffd060", dark: 60 },
  ocean: { loot: "#a0f0ff", beast: true },
  crystal: { vault: "#a090ff" },
  veined: { vault: "#40ffc0" },
};
const TUNE_LENGTH = 4;

function hurt(n) {
  useGame.setState({ hull: Math.max(5, useGame.getState().hull - n) });
  hitSound();
}

export function Realm({ world }) {
  const planet = world.planet;
  const R = REALMS[planet.type];
  const marks = useRef([]);
  const items = useRef([]);
  const stones = useRef([]);
  const beast = useRef();
  const st = useRef({
    next: 8,
    strikes: [],
    inGas: 0,
    step: 0,
    show: -1,
    showT: 3,
    on: -1,
  });

  const P = useMemo(() => {
    const rand = mulberry32(planet.seed * 53 + 11);
    const spot = (min, max) => {
      const a = rand() * Math.PI * 2;
      const d = min + rand() * (max - min);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      return { x, z, y: world.height(x, z) };
    };
    const vault = spot(110, 220);
    return {
      zones: Array.from({ length: R?.zone ? 14 : 0 }, () => ({
        ...spot(50, 380),
        r: 12 + rand() * 14,
      })),
      loot: Array.from({ length: R?.loot ? 10 : 0 }, (_, i) => ({
        ...spot(40, 380),
        key: `realm-${planet.id}-${i}`,
        fake: !!R.mirage && i % 2 === 0,
      })),
      stones: R?.vault
        ? [0, 1, 2, 3].map((i) => {
            const x = vault.x + Math.cos(i * 1.57) * 9;
            const z = vault.z + Math.sin(i * 1.57) * 9;
            return { x, z, y: world.height(x, z) };
          })
        : [],
      tune: Array.from({ length: TUNE_LENGTH }, () => Math.floor(rand() * 4)),
      vault,
    };
  }, [world]);

  useEffect(() => {
    if (R) playTransmissions(biomeTransmissions(planet.type), 1500);
    return () =>
      Object.assign(biome, { noJet: false, windX: 0, windZ: 0, drag: 1 });
  }, [world]);

  useFrame(({ camera, scene, clock }, delta) => {
    const S = useGame.getState();
    if (!R || S.phase !== "playing") return;
    const dt = Math.min(delta, 0.05);
    const s = st.current;
    const t = clock.elapsedTime;
    const { x, y, z } = camera.position;
    const near = (p, r) => Math.hypot(x - p.x, z - p.z) < r;

    if (R.dark) {
      scene.fog.color.set("#000000");
      scene.background?.set?.("#000000");
      scene.fog.near = 5;
      scene.fog.far = R.dark;
    }

    // ---- strikes: a ring warns you, then it lands ----
    if (R.strike) {
      s.next -= dt;
      if (s.next <= 0 && s.strikes.length < 6) {
        s.next = R.every * (0.6 + Math.random());
        const sx = x + (Math.random() - 0.5) * 36;
        const sz = z + (Math.random() - 0.5) * 36;
        s.strikes.push({ x: sx, z: sz, y: world.height(sx, sz), t: 1.6 });
      }
      s.strikes.forEach((k) => {
        const before = k.t;
        k.t -= dt;
        if (before > 0 && k.t <= 0) {
          boomSound();
          if (near(k, 4.5) && y - k.y < 6) hurt(7);
        }
      });
      s.strikes = s.strikes.filter((k) => k.t > -0.25);
      marks.current.forEach((m, i) => {
        const k = s.strikes[i];
        if (!m) return;
        m.visible = !!k;
        if (!k) return;
        m.position.set(k.x, k.y, k.z);
        m.children[1].visible = k.t <= 0;
      });
    }

    // ---- zones ----
    if (R.zone) {
      const zone = P.zones.find((p) => near(p, p.r) && y - p.y < 12);
      biome.noJet = !!(zone && R.noJet);
      biome.windX = zone && R.pull ? ((zone.x - x) / zone.r) * R.pull : 0;
      biome.windZ = zone && R.pull ? ((zone.z - z) / zone.r) * R.pull : 0;
      s.inGas = zone && R.hurts ? s.inGas + dt : 0;
      if (s.inGas > 1) {
        s.inGas = 0;
        hurt(R.hurts);
      }
    }

    // ---- things to collect ----
    P.loot.forEach((p, i) => {
      const m = items.current[i];
      if (!m) return;
      const taken = !!S.finds[p.key];
      const gone = p.fake && near(p, 14); // mirages fade as you get close
      m.visible = !taken && !gone;
      m.rotation.y = t + i;
      const h = p.y + (R.lift ? R.lift + Math.sin(t + i) * 2 : 1.5);
      m.position.set(p.x, h, p.z);
      if (m.visible && !p.fake && near(p, 3.5) && Math.abs(y - h) < 4) {
        useGame.setState({ finds: { ...S.finds, [p.key]: true } });
        addResources({ ferrite: 4, lumen: 6 });
        pickupChime();
      }
    });

    // ---- the vault plays a tune; step on the stones in the same order ----
    const vaultKey = `realm-${planet.id}-vault`;
    if (R.vault && !S.finds[vaultKey]) {
      let lit = -1;
      const on = P.stones.findIndex((p) => near(p, 2.5));
      if (near(P.vault, 40)) {
        if (s.step === 0 && !near(P.vault, 11)) {
          s.showT -= dt;
          if (s.showT <= 0) {
            s.show += 1;
            s.showT = s.show >= TUNE_LENGTH - 1 ? 4 : 0.8;
            if (s.show >= TUNE_LENGTH) s.show = 0;
            chime(P.tune[s.show]);
          }
          if (s.showT > 0.3) lit = P.tune[s.show] ?? -1;
        }
        if (on >= 0 && on !== s.on) {
          chime(on);
          s.step = on === P.tune[s.step] ? s.step + 1 : 0;
          if (s.step === TUNE_LENGTH) {
            useGame.setState({ finds: { ...S.finds, [vaultKey]: true } });
            addResources({ ferrite: 30, lumen: 40 });
            pickupChime();
            playTransmissions(biomeTransmissions("vault"), 300);
          }
        }
      }
      s.on = on;
      stones.current.forEach(
        (m, i) =>
          m &&
          (m.material.emissiveIntensity = i === lit || i === on ? 2 : 0.25),
      );
    }

    // ---- something very large under the sea ----
    if (beast.current) {
      const phase = (t % 45) / 9;
      beast.current.visible = phase < 1;
      beast.current.position.set(
        Math.cos(Math.floor(t / 45)) * 240,
        (world.seaLevel ?? 0) - 40 + Math.sin(phase * Math.PI) * 55,
        Math.sin(Math.floor(t / 45)) * 240,
      );
      beast.current.rotation.z = (phase - 0.5) * 2;
    }
  });

  if (!R) return null;
  return (
    <>
      {R.strike &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <group key={i} ref={(el) => (marks.current[i] = el)} visible={false}>
            <mesh position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[3.6, 4.5, 24]} />
              <meshBasicMaterial color={R.strike} toneMapped={false} />
            </mesh>
            <mesh position={[0, 20, 0]}>
              <cylinderGeometry args={[0.4, 2.5, 40, 6, 1, true]} />
              <meshBasicMaterial
                color={R.strike}
                transparent
                opacity={0.8}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      {P.zones.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]} scale={[p.r, p.r * 0.35, p.r]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshBasicMaterial
            color={R.zone}
            transparent
            opacity={0.18}
            depthWrite={false}
            side={2}
          />
        </mesh>
      ))}
      {P.loot.map((p, i) => (
        <mesh key={p.key} ref={(el) => (items.current[i] = el)}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color={R.loot}
            emissive={R.loot}
            emissiveIntensity={0.7}
            flatShading
          />
        </mesh>
      ))}
      {P.stones.map((p, i) => (
        <mesh
          key={i}
          ref={(el) => (stones.current[i] = el)}
          position={[p.x, p.y + 0.6, p.z]}
        >
          <cylinderGeometry args={[2, 2.4, 1.4, 6]} />
          <meshStandardMaterial
            color={R.vault}
            emissive={["#ff4060", "#40ff80", "#4080ff", "#ffd040"][i]}
            emissiveIntensity={0.25}
          />
        </mesh>
      ))}
      {R.vault && (
        <mesh position={[P.vault.x, P.vault.y + 30, P.vault.z]}>
          <cylinderGeometry args={[0.3, 0.3, 56, 6, 1, true]} />
          <meshBasicMaterial
            color={R.vault}
            transparent
            opacity={0.45}
            depthWrite={false}
          />
        </mesh>
      )}
      {R.beast && (
        <group ref={beast} visible={false}>
          <mesh scale={[60, 14, 16]}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshStandardMaterial
              color="#14303a"
              emissive="#06242a"
              flatShading
            />
          </mesh>
          <mesh position={[-10, 18, 0]} rotation={[0, 0, 0.5]}>
            <coneGeometry args={[7, 22, 4]} />
            <meshStandardMaterial color="#14303a" flatShading />
          </mesh>
        </group>
      )}
    </>
  );
}
