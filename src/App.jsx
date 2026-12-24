import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import World from "./game/World";
import Ship from "./game/Ship";
import Scanner from "./game/Scanner";
import Surface from "./game/Surface";
import PlanetSurface from "./game/PlanetSurface";
import HUD from "./ui/HUD";
import Menu from "./ui/Menu";
import Transmissions from "./ui/Transmissions";
import ScanLog from "./ui/ScanLog";
import Toast from "./ui/Toast";
import Dock from "./ui/Dock";
import { startVoice } from "./game/voice";
import { GroundHud } from "./game/Wardens";
import { ContractTracker } from "./ui/Contracts";
import CombatHud from "./ui/CombatHud";
import DataDeck from "./ui/DataDeck";
import { useGame, playTransmissions, discoverSystem } from "./game/store";
import { introTransmissions, driftIntroTransmissions } from "./game/lore";
import { setupInput } from "./game/input";
import { initAudio } from "./game/audio";
import { saveGame } from "./game/save";
import Interior from "./game/Interior";
import Derelicts from "./game/Derelicts";
import Hazards from "./game/Hazards";
import Settings from "./ui/Settings";

export default function App() {
  const phase = useGame((s) => s.phase);
  const mode = useGame((s) => s.mode);
  const gameMode = useGame((s) => s.gameMode);
  useEffect(() => startVoice(), []);
  const panelOpen = useGame(
    (s) =>
      s.showJournal ||
      s.showCosmo ||
      s.showUpgrades ||
      s.showStation ||
      s.showContracts,
  );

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

  // Autosave: every 10s, on every milestone, and when the tab closes
  useEffect(() => {
    const tick = setInterval(() => {
      const s = useGame.getState();
      if (s.phase === "playing" && s.playerName)
        useGame.setState({ playSeconds: s.playSeconds + 10 });
      saveGame();
    }, 10000);

    let prev = "";
    const unsub = useGame.subscribe((s) => {
      const sig = [
        s.phase,
        s.mode,
        Object.keys(s.scanned).length,
        Object.keys(s.achievements).length,
        Object.keys(s.fragments).length,
        s.wreckFound,
        s.atDoor,
        Object.keys(s.kept).length,
        s.echoSolved,
        s.choice,
        s.ch2Stage,
        s.farewell,
        s.systemSeed,
        s.resources.ferrite + s.resources.lumen,
        s.upgrades.engine + s.upgrades.scanner + (s.upgrades.jump ? 1 : 0),
        Object.keys(s.nodes).length,
        Object.keys(s.salvaged).length,
        s.objective,
      ].join("|");
      if (sig !== prev) {
        prev = sig;
        saveGame();
      }
    });

    const onLeave = () => saveGame();
    window.addEventListener("beforeunload", onLeave);
    return () => {
      clearInterval(tick);
      unsub();
      window.removeEventListener("beforeunload", onLeave);
    };
  }, []);

  // The opening story beat plays once, the first time the player begins.
  useEffect(() => {
    const s = useGame.getState();
    if (phase === "playing" && !s.introPlayed) {
      useGame.setState({ introPlayed: true });
      const name = s.playerName || "Pilot";
      playTransmissions(
        s.gameMode === "adventure"
          ? driftIntroTransmissions(name)
          : introTransmissions(name),
      );
      if (s.gameMode === "adventure") discoverSystem(); // the home system is the first entry
    }
  }, [phase]);

  return (
    <>
      <Canvas
        frameloop={panelOpen ? "never" : "always"}
        camera={{ fov: 70, near: 0.5, far: 30000, position: [0, 153, 2610] }}
      >
        <World />
        <Ship />
        <Scanner />
        <Derelicts />
        <Hazards />
        {mode === "surface" &&
          (gameMode === "adventure" ? <PlanetSurface /> : <Surface />)}
        {mode === "interior" && <Interior />}
        <EffectComposer>
          <Bloom luminanceThreshold={0.7} intensity={1.1} mipmapBlur />
        </EffectComposer>
      </Canvas>
      <HUD />
      <Transmissions />
      <ScanLog />
      <Toast />
      <Dock />
      <ContractTracker />
      <CombatHud />
      <GroundHud />
      <DataDeck />
      <Menu />
      <Settings />
    </>
  );
}
