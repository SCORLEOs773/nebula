import { useEffect, useRef } from "react";

const BLOCKED = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

export function useControls() {
  const keys = useRef({});

  useEffect(() => {
    const down = (e) => {
      if (e.target && e.target.tagName === "INPUT") return;
      if (BLOCKED.includes(e.code)) e.preventDefault();
      keys.current[e.code] = true;
    };
    const up = (e) => {
      keys.current[e.code] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  return keys;
}
