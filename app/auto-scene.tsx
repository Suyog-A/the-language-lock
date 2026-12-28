import { autoRooms } from "../data/auto-kannada.ts";
import type { ChoiceId } from "../data/story.ts";
import type { Phase } from "../lib/game.ts";

export function AutoScene({ stage, phase, speaking, busy, onChoice }: {
  stage: number; phase: Phase; speaking: boolean; busy: boolean; onChoice: (value: ChoiceId) => void;
}) {
  const room = autoRooms[stage];
  return <section className={`scene auto-scene auto-stage-${stage}`} aria-label={room.location} data-speaking={speaking}>
    <div className="scene-label"><i /> {room.location}</div>
    <div className="auto-street" aria-hidden="true">
      <div className="auto-buildings" />
      <div className="auto-road" />
      {stage === 2 && <div className="metro-sign">METRO</div>}
      <div className="auto-vehicle">
        <div className="auto-roof" /><div className="auto-body" /><div className="auto-window" />
        <div className="auto-driver"><div className="watchman-face"><i /><b /></div></div>
        <div className="auto-wheel auto-wheel-back" /><div className="auto-wheel auto-wheel-front" />
      </div>
    </div>
    {phase === "find" && room.choice && <div className="spots" aria-label="Fare choices">
      {room.choice.options.map(option => <button type="button" disabled={busy} key={option.id} onClick={() => onChoice(option.id)}>{option.label}</button>)}
    </div>}
    {phase === "escaped" && <div className="object-banner">You reached the metro.</div>}
  </section>;
}
