import { assess } from "./game.ts";
import { getLine, linesFor, roomsFor, type LanguageLine, type LineId, type StoryId } from "../data/story.ts";
import { helpLanguage, targetLanguages, type TargetCode } from "../data/settings.ts";
import { judge, speak, SarvamError, transcribe, translate, watchman, type Timing } from "./sarvam.ts";

export type SpokenLine = { fixed: LineId } | { line: LanguageLine; audio?: string };
export type Turn = {
  transcript: string; passed: boolean; suspicion: number; reply: SpokenLine;
  correction?: SpokenLine; timings: Timing[]; warnings: string[];
};

export async function runTurn(roomIndex: number, input: string | Blob, timings: Timing[], language: TargetCode, story: StoryId): Promise<Turn> {
  const report = (entry: Timing) => timings.push(entry);
  const room = roomsFor(story)[roomIndex];
  const lines = linesFor(language);
  const transcript = typeof input === "string" ? input : await transcribe(input, report, language);
  if (!/[\p{L}]/u.test(transcript)) throw new SarvamError("Saaras", 422, `No speech came through. Try again or type your ${targetLanguages[language].name} reply.`);
  const registerExamples = room.requireRespect ? {
    respectful: [lines.respectful.native, lines.respectful.roman],
    familiar: [lines.casual.native, lines.casual.roman],
  } : undefined;
  const scores = await judge(transcript.slice(0, 240), room.goal, report, registerExamples, language);
  const decision = assess(scores, roomIndex, transcript, language, story);
  const warnings: string[] = [];
  let reply: SpokenLine = { fixed: decision.passed ? room.success : decision.needsRespect ? "useRespect" : "retry" };
  let correction: SpokenLine | undefined = room.requireRespect && decision.needsRespect && !decision.passed
    ? { fixed: room.hints[2] } : undefined;
  const needsReply = !decision.passed && !decision.needsRespect;
  const needsCorrection = !correction && (decision.needsCorrection || decision.needsRespect);
  if ((needsReply || needsCorrection) && !(story === "auto" && decision.passed && room.choice)) {
    try {
      const example = getLine(language, room.hints[2]);
      const output = await watchman(transcript.slice(0, 240), room.goal, example.native, needsCorrection ? "correction" : "reply", report, language, story === "auto" ? "auto-rickshaw driver" : "library watchman");
      const [subtitle, audio] = await Promise.allSettled([
        translate(output.native, language, helpLanguage.code, report),
        speak(output.native, report, language),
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
