import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import World from "./game/World";
import Ship from "./game/Ship";
import HUD from "./ui/HUD";
import Menu from "./ui/Menu";
import Transmissions from "./ui/Transmissions";
import { useGame, playTransmissions } from "./game/store";
import { introTransmissions } from "./game/lore";

export default function App() {
  const phase = useGame((s) => s.phase);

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
        <EffectComposer>
          <Bloom luminanceThreshold={0.7} intensity={1.1} mipmapBlur />
        </EffectComposer>
      </Canvas>
      <HUD />
      <Transmissions />
      <Menu />
    </>
  );
}
