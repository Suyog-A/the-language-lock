import { roomsFor, storyAvailable } from "../../../data/story.ts";
import { defaultTarget, isTargetCode, maxWavBytes, targetLanguages } from "../../../data/settings.ts";
import { checkWav } from "../../../lib/wav.ts";
import { SarvamError, type Timing } from "../../../lib/sarvam.ts";
import { runTurn } from "../../../lib/turn.ts";

export const runtime = "nodejs";
export const maxDuration = 45;

export async function POST(request: Request) {
  const timings: Timing[] = [];
  const fail = (status: number, error: string) => Response.json({ error, timings }, { status });
  if (Number(request.headers.get("content-length")) > maxWavBytes + 4096) return fail(413, "The recording is too large.");
  try {
    const form = await request.formData();
    const language = form.get("language") ?? defaultTarget;
    if (!isTargetCode(language)) return fail(400, "Choose Marathi or Kannada.");
    const story = form.get("story") ?? "library";
    if (!storyAvailable(story, language)) return fail(400, "Choose a story available in this language.");
    const rooms = roomsFor(story);
    const stage = form.get("room");
    const room = Number(stage);
    if (typeof stage !== "string" || !/^\d$/.test(stage) || !rooms[room]) return fail(400, "Choose a room.");
    const audio = form.get("audio");
    const text = form.get("text");
    if (audio instanceof File) {
      const result = await checkWav(audio);
      if (result === "silence") return fail(422, "No speech heard. Move closer to the mic, or type your reply.");
      if (result === "invalid") return fail(422, "Record for at least a quarter of a second and at most eight seconds.");
      return Response.json(await runTurn(room, audio, timings, language, story));
    }
    if (typeof text !== "string" || !/[\p{L}]/u.test(text) || text.length > 240) return fail(400, `Enter a short ${targetLanguages[language].name} reply.`);
    return Response.json(await runTurn(room, text.trim(), timings, language, story));
  } catch (error) {
    if (error instanceof SarvamError) return fail(error.status === 422 ? 422 : 502, error.message);
    if (error instanceof TypeError) return fail(400, "That input could not be read. Try again or type a reply.");
    return fail(500, "The character could not respond. Please retry.");
  }
}
