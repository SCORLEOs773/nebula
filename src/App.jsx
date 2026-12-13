import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import World from "./game/World";
import Ship from "./game/Ship";
import HUD from "./ui/HUD";
import Menu from "./ui/Menu";

export default function App() {
  return (
    <>
      <Canvas camera={{ fov: 70, near: 0.1, far: 8000, position: [0, 3, 610] }}>
        <World />
        <Ship />
        <EffectComposer>
          <Bloom luminanceThreshold={0.7} intensity={1.1} mipmapBlur />
        </EffectComposer>
      </Canvas>
      <HUD />
      <Menu />
    </>
  );
}
