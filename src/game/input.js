import { useGame } from "./store";

// Accumulated mouse movement since the last frame. Ship.jsx reads and clears it.
export const mouse = { dx: 0, dy: 0 };

export function requestMouseCapture() {
  try {
    const r = document.body.requestPointerLock();
    if (r && r.catch) r.catch(() => {});
  } catch (e) {
    /* pointer lock unavailable */
  }
}

export function setupInput() {
  const onMove = (e) => {
    if (document.pointerLockElement) {
      mouse.dx += e.movementX;
      mouse.dy += e.movementY;
    }
  };
  const onLock = () => {
    const locked = !!document.pointerLockElement;
    useGame.setState({ mouseCaptured: locked });
    // Losing the mouse (Esc) while playing = pause
    const s = useGame.getState();
    const panel =
      s.showJournal ||
      s.showCosmo ||
      s.showUpgrades ||
      s.showStation ||
      s.showContracts;
    if (!locked && !panel && s.phase === "playing") {
      useGame.getState().setPhase("menu");
    }
  };
  window.addEventListener("mousemove", onMove);
  document.addEventListener("pointerlockchange", onLock);
  return () => {
    window.removeEventListener("mousemove", onMove);
    document.removeEventListener("pointerlockchange", onLock);
  };
}
