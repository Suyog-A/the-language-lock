import { isLineId } from "../../../data/story.ts";
import { fixedMedia } from "../../../lib/media.ts";

export const runtime = "nodejs";
export const maxDuration = 20;

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!isLineId(id)) return Response.json({ error: "That phrase is unavailable." }, { status: 404 });
  const result = await fixedMedia(id);
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
