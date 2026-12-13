import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import World from "./game/World";
import Ship from "./game/Ship";
import Scanner from "./game/Scanner";
import HUD from "./ui/HUD";
import Menu from "./ui/Menu";
import Transmissions from "./ui/Transmissions";
import ScanLog from "./ui/ScanLog";
import { useGame, playTransmissions } from "./game/store";
import { introTransmissions } from "./game/lore";
import { setupInput } from "./game/input";
import { initAudio } from "./game/audio";

export default function App() {
  const phase = useGame((s) => s.phase);

  // Mouse input + audio unlock (browsers require a click or key first)
  useEffect(() => {
    const cleanup = setupInput();
    const unlock = () => initAudio();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      cleanup();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // The opening story beat plays once, the first time the player begins.
  useEffect(() => {
    const s = useGame.getState();
    if (phase === "playing" && !s.introPlayed) {
      useGame.setState({ introPlayed: true });
      playTransmissions(introTransmissions());
    }
  }, [phase]);

  return (
    <>
      <Canvas
        camera={{ fov: 70, near: 0.5, far: 30000, position: [0, 153, 2610] }}
      >
        <World />
        <Ship />
        <Scanner />
        <EffectComposer>
          <Bloom luminanceThreshold={0.7} intensity={1.1} mipmapBlur />
        </EffectComposer>
      </Canvas>
      <HUD />
      <Transmissions />
      <ScanLog />
      <Menu />
    </>
  );
}
