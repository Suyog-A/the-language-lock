import assert from "node:assert/strict";
import { test } from "node:test";
import { assess, gameReducer, initialGame, newGame } from "../lib/game.ts";
import { checkWav, encodeWav } from "../lib/wav.ts";
import { lines, linesFor } from "../data/story.ts";

const scores = { intent: .92, targetLanguage: .95, polite: .89, rude: .04, natural: .90 };

test("understandable beginner Marathi passes and receives a correction", () => {
  const result = assess({ ...scores, natural: .21 }, 0);
  assert.equal(result.passed, true);
  assert.equal(result.needsCorrection, true);
});

test("the final door requires respect, and English and insults cannot pass", () => {
  assert.equal(assess({ ...scores, polite: .12 }, 2).passed, false);
  assert.equal(assess({ ...scores, targetLanguage: .06 }, 0).passed, false);
  assert.equal(assess({ ...scores, rude: .92 }, 0).passed, false);
  assert.equal(assess(scores, 2).passed, true);
});

test("the two taught door commands retain their register in either script", () => {
  const wrongRegister = { ...scores, intent: .38, targetLanguage: .42, polite: .25, rude: .81 };
  assert.equal(assess(wrongRegister, 2, lines.respectful.roman + "!").passed, true);
  assert.equal(assess(wrongRegister, 2, lines.respectful.native).passed, true);
  assert.equal(assess(scores, 2, lines.casual.roman).passed, false);
  assert.equal(assess(scores, 2, lines.casual.native).needsRespect, true);
  const kannada = linesFor("kn-IN");
  assert.equal(assess(wrongRegister, 2, kannada.respectful.roman, "kn-IN").passed, true);
  assert.equal(assess(wrongRegister, 2, kannada.open.native, "kn-IN").passed, true);
  assert.equal(assess(scores, 2, kannada.casual.native, "kn-IN").passed, false);
});

test("code makes the key and door state transitions and keeps practice history", () => {
  let game = gameReducer(initialGame, { type: "start" });
  game = gameReducer(game, { type: "hint" });
  assert.equal(game.remaining, 80_000);
  const pass = { type: "turn", passed: true, suspicion: 0 } as const;
  game = gameReducer(game, pass);
  game = gameReducer(game, { type: "next" });
  game = gameReducer(game, { type: "start" });
  game = gameReducer(game, pass);
  assert.equal(game.phase, "find");
  game = gameReducer(game, { type: "choice", choice: "book" });
  assert.equal(game.suspicion, 15);
  game = gameReducer(game, { type: "choice", choice: "under-table" });
  game = gameReducer(game, { type: "next" });
  game = gameReducer(game, { type: "start" });
  game = gameReducer(game, pass);
  assert.equal(game.phase, "escaped");
  assert.deepEqual(game.results.map(entry => entry.helped), [true, false, false]);
});

test("time and suspicion can fail a room, and retry resets its meters", () => {
  let game = gameReducer(initialGame, { type: "start" });
  game = gameReducer(game, { type: "tick", ms: 86_000 });
  assert.equal(game.phase, "failed");
  game = gameReducer(game, { type: "retry" });
  assert.equal(game.remaining, 85_000);
  game = gameReducer(game, { type: "start" });
  game = gameReducer(game, { type: "turn", passed: false, suspicion: 100 });
  assert.equal(game.phase, "failed");
});

test("the browser WAV format accepts a signal, rejects quiet audio and caps size", async () => {
  const signal = Float32Array.from({ length: 48_000 * 9 }, (_, index) => 0.08 * Math.sin(index / 10));
  const audio = encodeWav(signal, 48_000);
  assert.equal(audio.size, 256_044);
  assert.equal(await checkWav(new File([audio], "voice.wav")), "valid");
  assert.equal(await checkWav(new File([encodeWav(new Float32Array(16_000), 16_000)], "quiet.wav")), "silence");
  assert.equal(await checkWav(new File(["bad"], "bad.wav")), "invalid");
});

test("the Kannada ride unlocks its last step only after the correct fare choice", () => {
  let game = gameReducer(newGame("auto"), { type: "start" });
  const pass = { type: "turn", passed: true, suspicion: 0 } as const;
  game = gameReducer(game, pass);
  assert.equal(game.phase, "cleared");
  game = gameReducer(game, { type: "next" });
  game = gameReducer(game, { type: "start" });
  game = gameReducer(game, pass);
  assert.equal(game.phase, "find");
  const farePuzzle = game;
  assert.equal(gameReducer(game, { type: "choice", choice: "under-table" }), farePuzzle);
  game = gameReducer(game, { type: "choice", choice: "fare-60" });
  assert.equal(game.phase, "find");
  assert.equal(game.suspicion, 15);
  game = gameReducer(game, { type: "choice", choice: "fare-80" });
  assert.equal(game.phase, "cleared");
  game = gameReducer(game, { type: "next" });
  game = gameReducer(game, { type: "start" });
  game = gameReducer(game, pass);
  assert.equal(game.phase, "escaped");
  assert.equal(game.results.length, 3);
});
