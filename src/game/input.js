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
    const st = useGame.getState();
    useGame.setState({ mouseCaptured: locked });
    // Losing the mouse (Esc) while flying = pause. Not on the landing screen.
    if (!locked && st.phase === "playing" && st.mode !== "landed") {
      st.setPhase("menu");
    }
  };
  window.addEventListener("mousemove", onMove);
  document.addEventListener("pointerlockchange", onLock);
  return () => {
    window.removeEventListener("mousemove", onMove);
    document.removeEventListener("pointerlockchange", onLock);
  };
}
