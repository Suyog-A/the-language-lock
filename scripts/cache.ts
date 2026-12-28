import { readFile, writeFile, rename } from "node:fs/promises";
import { getLine, linesFor, type LineId } from "../data/story.ts";
import { targetLanguages, helpLanguage, isTargetCode, type TargetCode } from "../data/settings.ts";
import { speak, translate, type Timing } from "../lib/sarvam.ts";

if (!process.env.SARVAM_API_KEY?.trim()) {
  console.error("Missing SARVAM_API_KEY. Add it to .env.local before generating fixed audio.");
  process.exit(1);
}
const requested = process.argv[2];
if (requested && !isTargetCode(requested)) {
  console.error("Choose mr-IN or kn-IN, or run without an argument to cache both.");
  process.exit(1);
}
const languages: TargetCode[] = requested && isTargetCode(requested)
  ? [requested] : Object.values(targetLanguages).map(target => target.code);
let failed = false;
for (const language of languages) {
  const path = language === "kn-IN" ? "data/media-cache-kn.json" : "data/media-cache.json";
  const lines = linesFor(language);
  const entries: Partial<Record<LineId, { source: string; audio: string; en: string }>> =
    JSON.parse(await readFile(path, "utf8"));
  for (const id of Object.keys(lines) as LineId[]) {
    const line = getLine(language, id);
    const hasBlank = line.native.includes("___");
    if (line.native === entries[id]?.source && (entries[id]?.audio || hasBlank) && entries[id]?.en) continue;
    const report = (entry: Timing) => console.log(language, id, entry.product, entry.ms + " ms", entry.ok ? "OK" : "failed");
    try {
      const [audio, en] = await Promise.all([
        hasBlank ? Promise.resolve("") : speak(line.native, report, language),
        translate(line.native, language, helpLanguage.code, report),
      ]);
      entries[id] = { source: line.native, audio, en };
      await writeFile(path + ".tmp", JSON.stringify(entries, null, 2) + "\n");
      await rename(path + ".tmp", path);
    } catch (error) {
      console.error(language, id, error instanceof Error ? error.message : "Unexpected error");
      failed = true;
      break;
    }
  }
}
process.exitCode = failed ? 1 : 0;
