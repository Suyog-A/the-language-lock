// All authored Marathi copy lives here for native-speaker review.
export const lines = {
  water: { mr: "मला थोडं पाणी द्याल का?", roman: "Mala thoda paani dyaal ka?", en: "Could you give me some water?" },
  please: { mr: "कृपया", roman: "Krupaya", en: "Please" },
  thanks: { mr: "धन्यवाद", roman: "Dhanyavaad", en: "Thank you" },
  waterWord: { mr: "पाणी", roman: "Paani", en: "Water" },
  waterBlank: { mr: "मला थोडं ___ द्याल का?", roman: "Mala thoda ___ dyaal ka?", en: "Could you give me some ___?" },
  greeting: { mr: "नमस्कार. तुम्हाला काय हवं आहे?", roman: "Namaskaar. Tumhala kaay hava aahe?", en: "Hello. What would you like?" },
  bottle: { mr: "हे घ्या पाणी. बाटलीवरची चिठ्ठी वाचा.", roman: "He ghya paani. Baatalivarchi chitthi vaacha.", en: "Here’s some water. Read the note on the bottle." },
  retry: { mr: "कृपया पुन्हा सांगा.", roman: "Krupaya punha saanga.", en: "Please say that again." },
  key: { mr: "किल्ली कुठे आहे?", roman: "Killi kuthe aahe?", en: "Where is the key?" },
  keyWord: { mr: "किल्ली", roman: "Killi", en: "Key" },
  keyBlank: { mr: "___ कुठे आहे?", roman: "___ kuthe aahe?", en: "Where is the ___?" },
  under: { mr: "टेबलाखाली", roman: "Tebalaakhaali", en: "Under the table" },
  book: { mr: "पुस्तकात", roman: "Pustakaat", en: "Inside the book" },
  note: { mr: "किल्ली कुठे आहे ते विचारा.", roman: "Killi kuthe aahe te vichaara.", en: "Ask where the key is." },
  keyIntro: { mr: "चिठ्ठी वाचली का?", roman: "Chitthi vaachli ka?", en: "Did you read the note?" },
  direction: { mr: "किल्ली टेबलाखाली आहे.", roman: "Killi tebalaakhaali aahe.", en: "The key is under the table." },
  found: { mr: "हो, तीच किल्ली!", roman: "Ho, tich killi!", en: "Yes, that’s the key!" },
  open: { mr: "कृपया दार उघडा.", roman: "Krupaya daar ughadaa.", en: "Please open the door." },
  respectful: { mr: "दार उघडा", roman: "Daar ughadaa", en: "Open the door (respectful)" },
  casual: { mr: "दार उघड", roman: "Daar ughad", en: "Open the door (casual, with someone familiar)" },
  doorWord: { mr: "दार", roman: "Daar", en: "Door" },
  doorBlank: { mr: "कृपया ___ उघडा.", roman: "Krupaya ___ ughadaa.", en: "Please open the ___." },
  doorIntro: { mr: "किल्ली मिळाली. आता काय करू?", roman: "Killi milaali. Aata kaay karu?", en: "You found the key. What shall I do now?" },
  useRespect: { mr: "माझ्याशी जरा आदराने बोला.", roman: "Maajhyaashi jara aadaraane bola.", en: "Please speak to me a little more respectfully." },
  escaped: { mr: "नक्की. दार उघडतो.", roman: "Nakki. Daar ughadto.", en: "Of course. I’ll open the door." },
} as const;

export type LineId = keyof typeof lines;
export type LanguageLine = { mr: string; roman: string; en: string };
export type Room = {
  title: string; location: string; task: string; goal: string; seconds: number;
  phrases: readonly [LineId, LineId, LineId]; hints: readonly [LineId, LineId, LineId];
  intro: LineId; success: LineId; requireRespect: boolean;
};

export const rooms: readonly Room[] = [
  { title: "A glass of water", location: "Reading room", task: "Ask the watchman for some water.",
    goal: "Ask the watchman to give the learner drinking water.", seconds: 85,
    phrases: ["water", "please", "thanks"], hints: ["waterWord", "waterBlank", "water"], intro: "greeting", success: "bottle", requireRespect: false },
  { title: "The missing key", location: "Library stacks", task: "Ask where the key is, then follow the watchman’s directions.",
    goal: "Ask the watchman where the key is located.", seconds: 90,
    phrases: ["key", "under", "book"], hints: ["keyWord", "keyBlank", "key"], intro: "keyIntro", success: "direction", requireRespect: false },
  { title: "One last request", location: "Library exit", task: "Respectfully ask the watchman to open the door.",
    goal: "Ask the watchman to open the door respectfully. The casual familiar imperative is not respectful, while the formal imperative and respectful indirect requests are acceptable.",
    seconds: 85, phrases: ["open", "respectful", "casual"], hints: ["doorWord", "doorBlank", "open"], intro: "doorIntro", success: "escaped", requireRespect: true },
];

export function isLineId(value: unknown): value is LineId {
  return typeof value === "string" && Object.hasOwn(lines, value);
}
