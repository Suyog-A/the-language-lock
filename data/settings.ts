export const targetLanguages = {
  "mr-IN": { name: "Marathi", nativeName: "मराठी", script: "Devanagari", code: "mr-IN" },
  "kn-IN": { name: "Kannada", nativeName: "ಕನ್ನಡ", script: "Kannada script", code: "kn-IN" },
} as const;

export type TargetCode = keyof typeof targetLanguages;
export const defaultTarget: TargetCode = "mr-IN";
export const helpLanguage = { name: "English", code: "en-IN" } as const;

export function isTargetCode(value: unknown): value is TargetCode {
  return typeof value === "string" && Object.hasOwn(targetLanguages, value);
}

export const recordingSeconds = 8;
export const sampleRate = 16_000;
export const maxWavBytes = 44 + sampleRate * 2 * recordingSeconds;
