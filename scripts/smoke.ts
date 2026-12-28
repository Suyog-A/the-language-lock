import { readFile, mkdir, writeFile } from "node:fs/promises";
import { judge, speak, transcribe, translate, watchman, type Report } from "../lib/sarvam.ts";
import { targetLanguage, helpLanguage } from "../data/settings.ts";
import { lines, rooms } from "../data/story.ts";

if (!process.env.SARVAM_API_KEY?.trim()) {
  console.error("Missing SARVAM_API_KEY. Add it to .env.local, then run this script again.");
  process.exit(1);
}

let failures = 0;
const reports: TimingEntry[] = [];
type TimingEntry = Parameters<Report>[0];
const report: Report = (value) => reports.push(value);

async function check<T>(product: string, run: () => Promise<T>): Promise<T | undefined> {
  try {
    const result = await run();
    console.log(product + ": OK");
    return result;
  } catch (error) {
    failures++;
    console.error(product + ": " + (error instanceof Error ? error.message : "Unexpected error"));
  }
}

const example = lines.water.mr;
if (process.argv[2] === "--chat-only") {
  const reply = await check("Sarvam 105B", () => watchman(
    example, rooms[0].goal, example, "correction", report,
  ));
  if (reply) {
    console.log(reply.mr);
    console.log(reply.roman);
  }
  console.table(reports);
  process.exit(failures ? 1 : 0);
}
const mp3 = await check("Bulbul", () => speak(example, report));
const input = process.argv[2];
const audio = input ? await readFile(input) : mp3 ? Buffer.from(mp3, "base64") : null;
if (audio) {
  await check("Saaras", async () => {
    const result = await transcribe(new Blob([new Uint8Array(audio)], { type: input ? "audio/wav" : "audio/mpeg" }), report);
    if (!result) throw new Error("Empty transcript.");
    console.log(result);
  });
} else {
  failures++;
  console.error("Saaras: supply a short Marathi WAV recording to test independently of Bulbul.");
}
const scores = await check("Sarvam Prism", () => judge(example, rooms[0].goal, report));
if (scores) console.log(scores);
const reply = await check("Sarvam 105B", () => watchman(example, rooms[0].goal, example, "correction", report));
if (reply) console.log(reply);
const english = await check("Sarvam Translate", () => translate(example, targetLanguage.code, helpLanguage.code, report));
if (english) console.log(english);
if (mp3) {
  await mkdir("work", { recursive: true });
  await writeFile("work/sarvam-smoke.mp3", Buffer.from(mp3, "base64"));
}
console.table(reports);
process.exitCode = failures ? 1 : 0;
