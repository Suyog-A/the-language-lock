import { assess } from "./game.ts";
import { lines, rooms, type LanguageLine, type LineId } from "../data/story.ts";
import { helpLanguage, targetLanguage } from "../data/settings.ts";
import { judge, speak, SarvamError, transcribe, translate, watchman, type Timing } from "./sarvam.ts";

export type SpokenLine = { fixed: LineId } | { line: LanguageLine; audio?: string };
export type Turn = {
  transcript: string; passed: boolean; suspicion: number; reply: SpokenLine;
  correction?: SpokenLine; timings: Timing[]; warnings: string[];
};

export async function runTurn(roomIndex: number, input: string | Blob, timings: Timing[]): Promise<Turn> {
  const report = (entry: Timing) => timings.push(entry);
  const room = rooms[roomIndex];
  const transcript = typeof input === "string" ? input : await transcribe(input, report);
  if (!/[\p{L}]/u.test(transcript)) throw new SarvamError("Saaras", 422, "No speech came through. Try again or type your Marathi reply.");
  const registerExamples = room.requireRespect ? {
    respectful: [lines.respectful.mr, lines.respectful.roman],
    familiar: [lines.casual.mr, lines.casual.roman],
  } : undefined;
  const scores = await judge(transcript.slice(0, 240), room.goal, report, registerExamples);
  const decision = assess(scores, roomIndex, transcript);
  const warnings: string[] = [];
  let reply: SpokenLine = { fixed: decision.passed ? room.success : decision.needsRespect ? "useRespect" : "retry" };
  let correction: SpokenLine | undefined = room.requireRespect && decision.needsRespect && !decision.passed
    ? { fixed: room.hints[2] } : undefined;
  const needsReply = !decision.passed && !decision.needsRespect;
  const needsCorrection = !correction && (decision.needsCorrection || decision.needsRespect);
  if (needsReply || needsCorrection) {
    try {
      const example = lines[room.hints[2]];
      const output = await watchman(transcript.slice(0, 240), room.goal, example.mr, needsCorrection ? "correction" : "reply", report);
      const [subtitle, audio] = await Promise.allSettled([
        translate(output.mr, targetLanguage.code, helpLanguage.code, report),
        speak(output.mr, report),
      ]);
      if (subtitle.status === "rejected") warnings.push(subtitle.reason.message);
      if (audio.status === "rejected") warnings.push(audio.reason.message);
      if (subtitle.status === "fulfilled") {
        const generated: SpokenLine = { line: { ...output, en: subtitle.value }, audio: audio.status === "fulfilled" ? audio.value : undefined };
        if (needsCorrection) correction = generated;
        else reply = generated;
      }
    } catch (error) {
      warnings.push(error instanceof Error ? error.message : "The watchman’s generated reply was unavailable.");
    }
    if (needsCorrection && !correction) correction = { fixed: room.hints[2] };
  }
  return { transcript, passed: decision.passed, suspicion: decision.suspicion, reply, correction, timings, warnings };
}
