import { readFile, mkdir, writeFile } from "node:fs/promises";
import { judge, speak, transcribe, translate, watchman, type Report } from "../lib/sarvam.ts";
import { defaultTarget, helpLanguage, isTargetCode, targetLanguages } from "../data/settings.ts";
import { linesFor, rooms } from "../data/story.ts";

if (!process.env.SARVAM_API_KEY?.trim()) {
  console.error("Missing SARVAM_API_KEY. Add it to .env.local, then run this script again.");
  process.exit(1);
}
const args = process.argv.slice(2);
const language = args.find(value => value.startsWith("--language="))?.split("=")[1] ?? defaultTarget;
if (!isTargetCode(language)) {
  console.error("Choose --language=mr-IN or --language=kn-IN.");
  process.exit(1);
}

let failures = 0;
const reports: Parameters<Report>[0][] = [];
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

const example = linesFor(language).water.native;
const checkChat = () => check("Sarvam 105B", () => watchman(example, rooms[0].goal, example, "correction", report, language));
if (args.includes("--chat-only")) {
  const reply = await checkChat();
  if (reply) {
    console.log(reply.native);
    console.log(reply.roman);
  }
  console.table(reports);
  process.exit(failures ? 1 : 0);
}

const mp3 = await check("Bulbul", () => speak(example, report, language));
const input = args.find(value => !value.startsWith("--"));
const audio = input ? await readFile(input) : mp3 ? Buffer.from(mp3, "base64") : null;
if (audio) {
  await check("Saaras", async () => {
    const result = await transcribe(new Blob([new Uint8Array(audio)], { type: input ? "audio/wav" : "audio/mpeg" }), report, language);
    if (!result) throw new Error("Empty transcript.");
    console.log(result);
  });
} else {
  failures++;
  console.error(`Saaras: supply a short ${targetLanguages[language].name} WAV recording to test independently of Bulbul.`);
}

const scores = await check("Sarvam Prism", () => judge(example, rooms[0].goal, report, undefined, language));
if (scores) console.log(scores);
const reply = await checkChat();
if (reply) console.log(reply);
const english = await check("Sarvam Translate", () => translate(example, language, helpLanguage.code, report));
if (english) console.log(english);
if (mp3) {
  await mkdir("work", { recursive: true });
  await writeFile(language === defaultTarget ? "work/sarvam-smoke.mp3" : `work/sarvam-smoke-${language}.mp3`, Buffer.from(mp3, "base64"));
}
console.table(reports);
process.exitCode = failures ? 1 : 0;
