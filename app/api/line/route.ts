import { defaultTarget, isTargetCode } from "../../../data/settings.ts";
import { isLineId, linesFor } from "../../../data/story.ts";
import { fixedMedia } from "../../../lib/media.ts";

export const runtime = "nodejs";
export const maxDuration = 20;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const language = params.get("language") ?? defaultTarget;
  if (!isTargetCode(language)) return Response.json({ error: "Choose Marathi or Kannada." }, { status: 400 });
  const id = params.get("id");
  if (!isLineId(id) || !linesFor(language)[id]) return Response.json({ error: "That phrase is unavailable." }, { status: 404 });
  const result = await fixedMedia(id, language);
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
