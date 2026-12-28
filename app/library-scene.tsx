import type { Phase } from "../lib/game.ts";
import { rooms } from "../data/story.ts";

export function LibraryScene({ room, phase, suspicion, onSpot }: {
  room: number; phase: Phase; suspicion: number; onSpot: (correct: boolean) => void;
}) {
  return (
    <section className={`scene stage-${room} ${suspicion >= 55 ? "alert" : ""} ${phase === "escaped" ? "open" : ""}`} aria-label={rooms[room].location}>
      <div className="scene-label"><i /> {rooms[room].location}</div>
      <div className="architecture" aria-hidden="true">
        <div className="shelf left">{Array.from({ length: 6 }, (_, n) => <i key={n} />)}</div>
        <div className="arch"><div className="door"><i /></div></div>
        <div className="shelf right">{Array.from({ length: 6 }, (_, n) => <i key={n} />)}</div>
        <div className="lamp" /><div className="pool" /><div className="desk" />
      </div>
      {phase === "find" && <div className="spots" aria-label="Search locations">
        <button onClick={() => onSpot(false)}>Inside the book</button>
        <button onClick={() => onSpot(false)}>By the door</button>
        <button onClick={() => onSpot(true)}>Under the table</button>
      </div>}
      {room === 0 && phase === "cleared" && <div className="object-banner">The watchman handed you a bottle.</div>}
      {room === 1 && phase === "cleared" && <div className="object-banner">You found the library key.</div>}
      {phase === "escaped" && <div className="object-banner">The library door is open.</div>}
    </section>
  );
}
