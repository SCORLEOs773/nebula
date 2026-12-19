import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { PLANET_TYPES, planetPos } from "./systemGen";
import { makePlanetTexture } from "./planetTexture";
import Atmosphere from "./Atmosphere";
import { useGame } from "./store";
import * as THREE from "three";
import { formatDistance } from "./units";

const formatDist = formatDistance; // AU and light units now

export default function Planet({ planet: p }) {
  const group = useRef();
  const body = useRef();
  const distRef = useRef();
  const labelRef = useRef();
  const def = PLANET_TYPES[p.type];
  const texture = useMemo(() => makePlanetTexture(p), [p]);
  const tilt = 0.2 + (p.seed % 7) * 0.05;
  const scanned = useGame((s) => !!s.scanned[p.id]);

  useFrame((state, dt) => {
    planetPos(p, state.clock.elapsedTime, group.current.position);
    body.current.rotation.y += p.spin * dt;

    const d =
      state.camera.position.distanceTo(group.current.position) - p.radius;
    if (distRef.current) distRef.current.textContent = formatDist(d);
    if (labelRef.current) {
      const S = useGame.getState();
      labelRef.current.style.opacity =
        S.phase === "playing" && S.mode === "flight" ? 1 : 0;
    }
  });

  return (
    <group
      ref={group}
      position={[Math.cos(p.angle) * p.orbit, 0, Math.sin(p.angle) * p.orbit]}
    >
      <mesh ref={body} rotation={[p.axialTilt ?? 0.25, 0, 0]}>
        <sphereGeometry args={[p.radius, 96, 96]} />
        <meshStandardMaterial
          map={texture}
          roughness={def.rough}
          metalness={0}
        />
      </mesh>

      <Atmosphere
        radius={p.radius * 1.07}
        color={def.atmo}
        strength={def.atmoStrength}
      />

      {p.ring && (
        <group
          rotation={
            p.ringTilt
              ? [p.ringTilt[0], 0, p.ringTilt[1]]
              : [Math.PI / 2 + tilt, 0, 0]
          }
        >
          <mesh>
            <ringGeometry args={[p.radius * 1.5, p.radius * 2.1, 128]} />
            <meshStandardMaterial
              color={p.ringColors ? p.ringColors[0] : "#cdb89a"}
              transparent
              opacity={0.5}
              side={THREE.DoubleSide}
              depthWrite={false}
              roughness={1}
            />
          </mesh>
          <mesh>
            <ringGeometry args={[p.radius * 2.2, p.radius * 2.6, 128]} />
            <meshStandardMaterial
              color={p.ringColors ? p.ringColors[1] : "#b8a285"}
              transparent
              opacity={0.28}
              side={THREE.DoubleSide}
              depthWrite={false}
              roughness={1}
            />
          </mesh>
        </group>
      )}

      <Html
        position={[0, p.radius * 1.35, 0]}
        center
        zIndexRange={[0, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div
          ref={labelRef}
          style={{
            textAlign: "center",
            whiteSpace: "nowrap",
            transition: "opacity 0.6s",
            color: "#cfe8ff",
          }}
        >
          <div
            style={{
              fontSize: 13,
              letterSpacing: 4,
              opacity: scanned ? 1 : 0.7,
            }}
          >
            {scanned ? p.name.toUpperCase() : "UNKNOWN WORLD"}
          </div>
          <div style={{ fontSize: 11, opacity: 0.65, marginTop: 2 }}>
            {scanned ? `${p.designation} · ${def.label}` : "Unscanned"} ·{" "}
            <span ref={distRef} />
          </div>
          {p.anchor && (
            <div
              style={{
                fontSize: 11,
                letterSpacing: 3,
                marginTop: 4,
                color: "#ffb347",
              }}
            >
              ⌁ SIGNAL SOURCE
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}
