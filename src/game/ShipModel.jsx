import { useMemo } from "react";
import { buildShip } from "./buildShip";

// The ship's look. Lives inside the group that Ship.jsx moves and rotates.
export default function ShipModel() {
  const model = useMemo(() => buildShip(), []);
  return <primitive object={model} />;
}
