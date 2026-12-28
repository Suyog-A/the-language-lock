import type { Scores } from "./sarvam.ts";
import { rooms } from "../data/story.ts";

export const hintCosts = [5, 10, 15] as const;

export function assess(scores: Scores, roomIndex: number) {
  const understood = scores.intent >= 0.64 && scores.marathi >= 0.58;
  const respectful = scores.polite >= 0.59 && scores.rude < 0.65;
  const passed = understood && scores.rude < 0.78 && (!rooms[roomIndex].requireRespect || respectful);
  const suspicion = passed ? Math.round(scores.rude * 12)
    : Math.max(8, Math.round(24 * (1 - scores.intent) + 12 * (1 - scores.marathi)
      + 24 * scores.rude + (understood && !respectful ? 15 : 0)));
  return { passed, suspicion, needsCorrection: passed && (scores.natural < 0.62 || !respectful), needsRespect: understood && !respectful };
}

export type Phase = "lesson" | "speak" | "find" | "cleared" | "failed" | "escaped";
export type Game = {
  room: number; phase: Phase; remaining: number; suspicion: number; hints: number;
  helped: boolean; transcript: string; results: { room: number; helped: boolean; transcript: string }[];
};
export type Action = { type: "start" | "hint" | "retry" | "next" }
  | { type: "tick"; ms: number }
  | { type: "turn"; passed: boolean; suspicion: number; transcript?: string }
  | { type: "spot"; correct: boolean };

function newRoom(room: number, results: Game["results"], helped = false): Game {
  return { room, phase: "lesson", remaining: rooms[room].seconds * 1000, suspicion: 0, hints: 0, helped, transcript: "", results };
}

export const initialGame = newRoom(0, []);

function checkFailure(game: Game): Game {
  return game.remaining <= 0 || game.suspicion >= 100 ? { ...game, phase: "failed" } : game;
}

function clear(game: Game): Game {
  return {
    ...game, phase: game.room === rooms.length - 1 ? "escaped" : "cleared",
    results: [...game.results, { room: game.room, helped: game.helped, transcript: game.transcript }],
  };
}

export function gameReducer(game: Game, action: Action): Game {
  switch (action.type) {
    case "start": return game.phase === "lesson" ? { ...game, phase: "speak" } : game;
    case "tick":
      return game.phase === "speak" || game.phase === "find"
        ? checkFailure({ ...game, remaining: Math.max(0, game.remaining - action.ms) }) : game;
    case "hint": {
      const cost = hintCosts[game.hints];
      return game.phase === "speak" && cost
        ? checkFailure({ ...game, hints: game.hints + 1, helped: true, remaining: Math.max(0, game.remaining - cost * 1000) }) : game;
    }
    case "turn": {
      if (game.phase !== "speak") return game;
      const updated = checkFailure({ ...game, suspicion: Math.min(100, game.suspicion + action.suspicion) });
      if (updated.phase === "failed" || !action.passed) return updated;
      const accepted = { ...updated, transcript: action.transcript ?? "" };
      return game.room === 1 ? { ...accepted, phase: "find" } : clear(accepted);
    }
    case "spot":
      if (game.phase !== "find") return game;
      return action.correct ? clear(game) : checkFailure({ ...game, suspicion: Math.min(100, game.suspicion + 15) });
    case "next": return game.phase === "cleared" ? newRoom(game.room + 1, game.results) : game;
    case "retry": return game.phase === "failed" ? newRoom(game.room, game.results, game.helped) : game;
  }
}
