import { kannadaLines } from "./kannada.ts";
import { autoLines, autoRooms } from "./auto-kannada.ts";
import { searchSpots, type SearchSpot } from "./scene.ts";
import type { TargetCode } from "./settings.ts";

// All authored Marathi copy lives here for native-speaker review.
export const lines = {
  water: { native: "मला थोडं पाणी द्याल का?", roman: "Mala thoda paani dyaal ka?", en: "Could you give me some water?" },
  please: { native: "कृपया", roman: "Krupaya", en: "Please" },
  thanks: { native: "धन्यवाद", roman: "Dhanyavaad", en: "Thank you" },
  waterWord: { native: "पाणी", roman: "Paani", en: "Water" },
  waterBlank: { native: "मला थोडं ___ द्याल का?", roman: "Mala thoda ___ dyaal ka?", en: "Could you give me some ___?" },
  greeting: { native: "नमस्कार. तुम्हाला काय हवं आहे?", roman: "Namaskaar. Tumhala kaay hava aahe?", en: "Hello. What would you like?" },
  bottle: { native: "हे घ्या पाणी. बाटलीवरची चिठ्ठी वाचा.", roman: "He ghya paani. Baatalivarchi chitthi vaacha.", en: "Here’s some water. Read the note on the bottle." },
  retry: { native: "कृपया पुन्हा सांगा.", roman: "Krupaya punha saanga.", en: "Please say that again." },
  key: { native: "किल्ली कुठे आहे?", roman: "Killi kuthe aahe?", en: "Where is the key?" },
  keyWord: { native: "किल्ली", roman: "Killi", en: "Key" },
  keyBlank: { native: "___ कुठे आहे?", roman: "___ kuthe aahe?", en: "Where is the ___?" },
  under: { native: "टेबलाखाली", roman: "Tebalaakhaali", en: "Under the table" },
  book: { native: "पुस्तकात", roman: "Pustakaat", en: "Inside the book" },
  note: { native: "किल्ली कुठे आहे ते विचारा.", roman: "Killi kuthe aahe te vichaara.", en: "Ask where the key is." },
  keyIntro: { native: "चिठ्ठी वाचली का?", roman: "Chitthi vaachli ka?", en: "Did you read the note?" },
  direction: { native: "किल्ली टेबलाखाली आहे.", roman: "Killi tebalaakhaali aahe.", en: "The key is under the table." },
  found: { native: "हो, तीच किल्ली!", roman: "Ho, tich killi!", en: "Yes, that’s the key!" },
  open: { native: "कृपया दार उघडा.", roman: "Krupaya daar ughadaa.", en: "Please open the door." },
  respectful: { native: "दार उघडा", roman: "Daar ughadaa", en: "Open the door (respectful)" },
  casual: { native: "दार उघड", roman: "Daar ughad", en: "Open the door (casual, with someone familiar)" },
  doorWord: { native: "दार", roman: "Daar", en: "Door" },
  doorBlank: { native: "कृपया ___ उघडा.", roman: "Krupaya ___ ughadaa.", en: "Please open the ___." },
  doorIntro: { native: "किल्ली मिळाली. आता काय करू?", roman: "Killi milaali. Aata kaay karu?", en: "You found the key. What shall I do now?" },
  useRespect: { native: "माझ्याशी जरा आदराने बोला.", roman: "Maajhyaashi jara aadaraane bola.", en: "Please speak to me a little more respectfully." },
  escaped: { native: "नक्की. दार उघडतो.", roman: "Nakki. Daar ughadto.", en: "Of course. I’ll open the door." },
} as const;

export type LibraryLineId = keyof typeof lines;
export type LineId = LibraryLineId | keyof typeof autoLines;
export type ChoiceId = SearchSpot | "fare-60" | "fare-80" | "fare-100";
export type StoryId = "library" | "auto";
export type LanguageLine = { native: string; roman: string; en: string };

const allKannadaLines = { ...kannadaLines, ...autoLines };

export function linesFor(language: TargetCode): Record<LibraryLineId, LanguageLine> & Partial<Record<LineId, LanguageLine>> {
  return language === "kn-IN" ? allKannadaLines : lines;
}

export function storyAvailable(story: unknown, language: TargetCode): story is StoryId {
  return story === "library" || (story === "auto" && language === "kn-IN");
}

export function roomsFor(story: StoryId): readonly Room[] {
  return story === "auto" ? autoRooms : rooms;
}
export type Room = {
  title: string; location: string; task: string; goal: string; seconds: number;
  phrases: readonly [LineId, LineId, LineId]; hints: readonly [LineId, LineId, LineId];
  intro: LineId; success: LineId; requireRespect: boolean;
  choice?: { prompt: string; options: readonly { id: ChoiceId; label: string }[]; correct: ChoiceId; success: LineId; retry: string };
};

export const rooms: readonly Room[] = [
  { title: "A glass of water", location: "Reading room", task: "Ask the watchman for some water.",
    goal: "Ask the watchman to give the learner drinking water.", seconds: 85,
    phrases: ["water", "please", "thanks"], hints: ["waterWord", "waterBlank", "water"], intro: "greeting", success: "bottle", requireRespect: false },
  { title: "The missing key", location: "Library stacks", task: "Ask where the key is, then follow the watchman’s directions.",
    goal: "Ask the watchman where the key is located.", seconds: 90,
    phrases: ["key", "under", "book"], hints: ["keyWord", "keyBlank", "key"], intro: "keyIntro", success: "direction", requireRespect: false,
    choice: { prompt: "Listen to the directions, then choose where to look in the room.", options: searchSpots,
      correct: "under-table", success: "found", retry: "Nothing there. Replay the watchman’s directions and try another spot." } },
  { title: "One last request", location: "Library exit", task: "Respectfully ask the watchman to open the door.",
    goal: "Ask the watchman to open the library door. The intended action is opening the door.",
    seconds: 85, phrases: ["open", "respectful", "casual"], hints: ["doorWord", "doorBlank", "open"], intro: "doorIntro", success: "escaped", requireRespect: true },
];

export function isLineId(value: unknown): value is LineId {
  return typeof value === "string" && Object.hasOwn(allKannadaLines, value);
}

export function getLine(language: TargetCode, id: LineId): LanguageLine {
  const line = linesFor(language)[id];
  if (!line) throw new Error(`Line ${id} is unavailable in ${language}.`);
  return line;
}
