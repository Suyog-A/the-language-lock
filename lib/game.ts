import type { Scores } from "./sarvam.ts";
import { getLine, roomsFor, type ChoiceId, type LibraryLineId, type StoryId } from "../data/story.ts";
import { defaultTarget, type TargetCode } from "../data/settings.ts";


export const hintCosts = [5, 10, 15] as const;

function matchesTaughtForm(input: string, id: LibraryLineId, language: TargetCode) {
  const line = getLine(language, id);
  const normalize = (text: string) => text.normalize("NFC").toLowerCase().replace(/[\p{P}\s]+/gu, "");
  const normalized = normalize(input);
  return normalized === normalize(line.native) || normalized === normalize(line.roman);
}

export function assess(scores: Scores, roomIndex: number, utterance = "", language: TargetCode = defaultTarget, story: StoryId = "library") {
  const requiresRespect = roomsFor(story)[roomIndex].requireRespect;
  const knownRespectful = requiresRespect && (matchesTaughtForm(utterance, "respectful", language) || matchesTaughtForm(utterance, "open", language));
  const knownCasual = requiresRespect && matchesTaughtForm(utterance, "casual", language);
  const understood = knownRespectful || knownCasual || (scores.intent >= 0.64 && scores.targetLanguage >= 0.58);
  const respectful = knownRespectful || (!knownCasual && scores.polite >= 0.59 && scores.rude < 0.65);
  const passed = understood && (knownRespectful || scores.rude < 0.78) && (!requiresRespect || respectful);
  const suspicion = passed ? Math.round(scores.rude * 12)
    : Math.max(8, Math.round(24 * (1 - scores.intent) + 12 * (1 - scores.targetLanguage)
      + 24 * scores.rude + (understood && !respectful ? 15 : 0)));
  return { passed, suspicion, needsCorrection: passed && !knownRespectful && (scores.natural < 0.62 || !respectful), needsRespect: understood && !respectful };
}

export type Phase = "lesson" | "speak" | "find" | "cleared" | "failed" | "escaped";
export type Game = {
  story: StoryId; room: number; phase: Phase; remaining: number; suspicion: number; hints: number;
  helped: boolean; transcript: string; results: { room: number; helped: boolean; transcript: string }[];
};
export type Action = { type: "start" | "hint" | "retry" | "next" }
  | { type: "tick"; ms: number }
  | { type: "turn"; passed: boolean; suspicion: number; transcript?: string }
  | { type: "choice"; choice: ChoiceId };

function newRoom(story: StoryId, room: number, results: Game["results"], helped = false): Game {
  return { story, room, phase: "lesson", remaining: roomsFor(story)[room].seconds * 1000, suspicion: 0, hints: 0, helped, transcript: "", results };
}

export function newGame(story: StoryId): Game {
  return newRoom(story, 0, []);
}

export const initialGame = newGame("library");

function checkFailure(game: Game): Game {
  return game.remaining <= 0 || game.suspicion >= 100 ? { ...game, phase: "failed" } : game;
}

function clear(game: Game): Game {
  return {
    ...game, phase: game.room === roomsFor(game.story).length - 1 ? "escaped" : "cleared",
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
      return roomsFor(game.story)[game.room].choice ? { ...accepted, phase: "find" } : clear(accepted);
    }
    case "choice": {
      if (game.phase !== "find") return game;
      const options = roomsFor(game.story)[game.room].choice;
      if (!options?.options.some(option => option.id === action.choice)) return game;
      return action.choice === options.correct ? clear(game) : checkFailure({ ...game, suspicion: Math.min(100, game.suspicion + 15) });
    }
    case "next": return game.phase === "cleared" ? newRoom(game.story, game.room + 1, game.results) : game;
    case "retry": return game.phase === "failed" ? newRoom(game.story, game.room, game.results, game.helped) : game;
  }
}
