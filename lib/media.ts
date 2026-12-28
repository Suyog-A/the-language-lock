import { lines, type LineId } from "../data/story.ts";
import { helpLanguage, targetLanguage } from "../data/settings.ts";
import { speak, translate, type Timing } from "./sarvam.ts";
import seed from "../data/media-cache.json";

export type Media = { audio: string; en: string; source: string };
const stored: Partial<Record<LineId, Media>> = seed;
const memory = new Map<LineId, { audio?: string; en?: string }>();
const pending = new Map<LineId, Promise<MediaResult>>();
type MediaResult = { audio?: string; en: string; warnings: string[]; timings: Timing[]; cached: boolean };

export function fixedMedia(id: LineId): Promise<MediaResult> {
  const line = lines[id];
  const saved = stored[id];
  if (saved?.source === line.mr && (saved.audio || line.mr.includes("___")) && saved.en) {
    return Promise.resolve({ audio: saved.audio, en: saved.en, warnings: [], timings: [], cached: true });
  }
  const running = pending.get(id);
  if (running) return running;
  const request = loadMedia(id);
  pending.set(id, request);
  void request.finally(() => pending.delete(id)).catch(() => {});
  return request;
}

async function loadMedia(id: LineId): Promise<MediaResult> {
  const line = lines[id];
  const entry = memory.get(id) || {};
  const hasBlank = line.mr.includes("___");
  if ((entry.audio || hasBlank) && entry.en) return { ...entry, en: entry.en, warnings: [], timings: [], cached: true };
  const timings: Timing[] = [];
  const warnings: string[] = [];
  const report = (entry: Timing) => timings.push(entry);
  const [voice, subtitle] = await Promise.allSettled([
    hasBlank ? "" : entry.audio ?? speak(line.mr, report),
    entry.en ?? translate(line.mr, targetLanguage.code, helpLanguage.code, report),
  ]);
  if (voice.status === "fulfilled") entry.audio = voice.value;
  else warnings.push(voice.reason.message);
  if (subtitle.status === "fulfilled") entry.en = subtitle.value;
  else warnings.push(subtitle.reason.message);
  memory.set(id, entry);
  return { ...entry, en: entry.en || line.en, warnings: [...new Set(warnings)], timings, cached: false };
}
