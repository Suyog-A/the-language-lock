"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import type { Phase } from "../lib/game.ts";
import { searchSpots, type SearchSpot } from "../data/scene.ts";
import { rooms } from "../data/story.ts";

const Library3D = dynamic(() => import("./library-3d"), { ssr: false });

class SceneErrorBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onUnavailable(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function LibraryScene({ room, phase, suspicion, onSpot, busy, speaking }: {
  room: number; phase: Phase; suspicion: number; onSpot: (spot: SearchSpot) => void; busy: boolean; speaking: boolean;
}) {
  const [mode, setMode] = useState<"2D" | "3D">("2D");
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const markReady = useCallback(() => setReady(true), []);
  const fallBack = useCallback(() => {
    setMode("2D");
    setUnavailable(true);
    setReady(false);
  }, []);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveMotion = () => setReducedMotion(motion.matches);
    saveMotion();
    motion.addEventListener("change", saveMotion);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    if (!context) fallBack();
    else {
      context.getExtension("WEBGL_lose_context")?.loseContext();
      let prefers2D = false;
      try { prefers2D = localStorage.getItem("language-lock-view") === "2D"; } catch { /* Storage can be blocked. */ }
      if (!prefers2D) setMode("3D");
    }
    return () => motion.removeEventListener("change", saveMotion);
  }, [fallBack]);

  function selectMode(next: "2D" | "3D") {
    setReady(false);
    setMode(next);
    try { localStorage.setItem("language-lock-view", next); } catch { /* Browsers can block storage. */ }
  }

  const view = mode === "3D" && ready ? "3D" : "2D";

  return (
    <section className={`scene stage-${room} ${suspicion >= 55 ? "alert" : ""} ${phase === "escaped" ? "open" : ""} ${view === "3D" ? "scene-rendered" : ""}`} aria-label={rooms[room].location} data-view={view} data-speaking={speaking}>
      <div className="scene-label"><i /> {rooms[room].location}</div>
      <button className="view-toggle" type="button" onClick={() => selectMode(mode === "3D" ? "2D" : "3D")}
        disabled={unavailable} aria-label={unavailable ? "3D unavailable. Using 2D view." : `Switch to ${mode === "3D" ? "2D" : "3D"} view`}>
        {mode === "3D" ? "2D view" : unavailable ? "2D view" : "3D view"}
      </button>
      <div className="architecture" aria-hidden="true">
        <div className="shelf left">{Array.from({ length: 6 }, (_, n) => <i key={n} />)}</div>
        <div className="arch"><div className="door"><i /></div></div>
        <div className="shelf right">{Array.from({ length: 6 }, (_, n) => <i key={n} />)}</div>
        <div className="watchman-2d"><div className="watchman-face"><i /><b /></div></div>
        <div className="lamp" /><div className="pool" /><div className="desk" />
      </div>
      {mode === "3D" && <SceneErrorBoundary onUnavailable={fallBack}>
        <Library3D room={room} phase={phase} suspicion={suspicion} onSpot={onSpot}
          onReady={markReady} onUnavailable={fallBack} reducedMotion={reducedMotion} speaking={speaking} />
      </SceneErrorBoundary>}
      {phase === "find" && <div className="spots" aria-label="Search locations">
        {searchSpots.map(spot => <button key={spot.id} disabled={busy} onClick={() => onSpot(spot.id)}>{spot.label}</button>)}
      </div>}
      {room === 0 && phase === "cleared" && <div className="object-banner">The watchman handed you a bottle.</div>}
      {room === 1 && phase === "cleared" && <div className="object-banner">You found the library key.</div>}
      {phase === "escaped" && <div className="object-banner">The library door is open.</div>}
    </section>
  );
}
