import { linesFor, type LineId } from "../data/story.ts";
import { helpLanguage, type TargetCode } from "../data/settings.ts";
import { speak, translate, type Timing } from "./sarvam.ts";
import marathiSeed from "../data/media-cache.json";
import kannadaSeed from "../data/media-cache-kn.json";

export type Media = { audio: string; en: string; source: string };
const stored: Record<TargetCode, Partial<Record<LineId, Media>>> = { "mr-IN": marathiSeed, "kn-IN": kannadaSeed };
const memory = new Map<string, { audio?: string; en?: string }>();
const pending = new Map<string, Promise<MediaResult>>();
type MediaResult = { audio?: string; en: string; warnings: string[]; timings: Timing[]; cached: boolean };

export function fixedMedia(id: LineId, language: TargetCode): Promise<MediaResult> {
  const line = linesFor(language)[id];
  const saved = stored[language][id];
  const cacheKey = `${language}:${id}`;
  if (saved?.source === line.native && (saved.audio || line.native.includes("___")) && saved.en) {
    return Promise.resolve({ audio: saved.audio, en: saved.en, warnings: [], timings: [], cached: true });
  }
  const running = pending.get(cacheKey);
  if (running) return running;
  const request = loadMedia(id, language, cacheKey);
  pending.set(cacheKey, request);
  void request.finally(() => pending.delete(cacheKey)).catch(() => {});
  return request;
}

async function loadMedia(id: LineId, language: TargetCode, cacheKey: string): Promise<MediaResult> {
  const line = linesFor(language)[id];
  const entry = memory.get(cacheKey) || {};
  const hasBlank = line.native.includes("___");
  if ((entry.audio || hasBlank) && entry.en) return { ...entry, en: entry.en, warnings: [], timings: [], cached: true };
  const timings: Timing[] = [];
  const warnings: string[] = [];
  const report = (entry: Timing) => timings.push(entry);
  const [voice, subtitle] = await Promise.allSettled([
    hasBlank ? "" : entry.audio ?? speak(line.native, report, language),
    entry.en ?? translate(line.native, language, helpLanguage.code, report),
  ]);
  if (voice.status === "fulfilled") entry.audio = voice.value;
  else warnings.push(voice.reason.message);
  if (subtitle.status === "fulfilled") entry.en = subtitle.value;
  else warnings.push(subtitle.reason.message);
  memory.set(cacheKey, entry);
  return { ...entry, en: entry.en || line.en, warnings: [...new Set(warnings)], timings, cached: false };
}
