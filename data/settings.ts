export const targetLanguage = { name: "Marathi", code: "mr-IN" } as const;
export const helpLanguage = { name: "English", code: "en-IN" } as const;
export const recordingSeconds = 8;
export const sampleRate = 16_000;
export const maxWavBytes = 44 + sampleRate * 2 * recordingSeconds;
