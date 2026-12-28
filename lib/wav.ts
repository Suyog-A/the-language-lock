import { maxWavBytes, sampleRate } from "../data/settings.ts";

export function encodeWav(samples: Float32Array, inputRate: number) {
  const ratio = inputRate / sampleRate;
  const length = Math.min(Math.floor(samples.length / ratio), (maxWavBytes - 44) / 2);
  const view = new DataView(new ArrayBuffer(44 + 2 * length));
  function tag(offset: number, value: string) {
    for (let index = 0; index < value.length; index++) view.setUint8(offset + index, value.charCodeAt(index));
  }
  tag(0, "RIFF");
  view.setUint32(4, view.byteLength - 8, true);
  tag(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, 2 * length, true);

  for (let index = 0; index < length; index++) {
    const start = Math.floor(index * ratio);
    const end = Math.max(start + 1, Math.floor((index + 1) * ratio));
    let total = 0;
    for (let sample = start; sample < end; sample++) total += samples[sample] || 0;
    const value = Math.max(-1, Math.min(1, total / (end - start)));
    view.setInt16(44 + 2 * index, Math.round(value * (value < 0 ? 32768 : 32767)), true);
  }
  return new Blob([view.buffer], { type: "audio/wav" });
}

export async function checkWav(file: File): Promise<"valid" | "silence" | "invalid"> {
  if (file.size < 44 + sampleRate * 2 / 4 || file.size > maxWavBytes) return "invalid";
  const view = new DataView(await file.arrayBuffer());
  const tag = (offset: number) => String.fromCharCode(...new Uint8Array(view.buffer, offset, 4));
  if (tag(0) !== "RIFF" || tag(8) !== "WAVE" || tag(12) !== "fmt " || tag(36) !== "data"
    || view.getUint32(16, true) !== 16 || view.getUint16(20, true) !== 1
    || view.getUint16(22, true) !== 1 || view.getUint32(24, true) !== sampleRate
    || view.getUint16(34, true) !== 16 || view.getUint32(40, true) !== file.size - 44 || file.size % 2 !== 0) return "invalid";
  let activeWindows = 0;
  for (let start = 44; start + 640 <= file.size; start += 640) {
    let power = 0;
    for (let index = start; index < start + 640; index += 2) power += (view.getInt16(index, true) / 32768) ** 2;
    if (power / 320 >= 0.000025) activeWindows++;
  }
  return activeWindows >= 3 ? "valid" : "silence";
}
