import { readFile, writeFile, rename } from "node:fs/promises";
import { lines, type LineId } from "../data/story.ts";
import { targetLanguage, helpLanguage } from "../data/settings.ts";
import { speak, translate, type Timing } from "../lib/sarvam.ts";

if (!process.env.SARVAM_API_KEY?.trim()) {
  console.error("Missing SARVAM_API_KEY. Add it to .env.local before generating fixed audio.");
  process.exit(1);
}
const path = "data/media-cache.json";
const entries: Partial<Record<LineId, { source: string; audio: string; en: string }>> =
  JSON.parse(await readFile(path, "utf8"));
const ids = Object.keys(lines) as LineId[];
let failed = false;
for (const id of ids) {
  const line = lines[id];
  if (line.mr === entries[id]?.source && (entries[id]?.audio || line.mr.includes("___")) && entries[id]?.en) continue;
  const report = (entry: Timing) => console.log(id, entry.product, entry.ms + " ms", entry.ok ? "OK" : "failed");
  try {
    const [audio, en] = await Promise.all([
      line.mr.includes("___") ? Promise.resolve("") : speak(line.mr, report),
      translate(line.mr, targetLanguage.code, helpLanguage.code, report),
    ]);
    entries[id] = { source: line.mr, audio, en };
    await writeFile(path + ".tmp", JSON.stringify(entries, null, 2) + "\n");
    await rename(path + ".tmp", path);
  } catch (error) {
    console.error(id, error instanceof Error ? error.message : "Unexpected error");
    failed = true;
    break;
  }
}
process.exitCode = failed ? 1 : 0;
