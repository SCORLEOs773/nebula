import { Canvas } from "@react-three/fiber";
import World from "./game/World";
import Ship from "./game/Ship";
import HUD from "./ui/HUD";

export default function App() {
  return (
    <>
      <Canvas camera={{ fov: 70, near: 0.1, far: 8000, position: [0, 3, 610] }}>
        <World />
        <Ship />
      </Canvas>
      <HUD />
    </>
  );
}
