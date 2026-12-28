import { recordingSeconds } from "../data/settings.ts";
import { encodeWav } from "./wav.ts";

export async function record(onFinish: (clip: Blob) => void, signal: AbortSignal) {
  const context = new AudioContext();
  let stream: MediaStream | undefined;
  function release() {
    stream?.getTracks().forEach(track => track.stop());
    if (context.state !== "closed") void context.close().catch(() => {});
  }
  signal.addEventListener("abort", release, { once: true });
  try {
    signal.throwIfAborted();
    await context.resume();
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    signal.throwIfAborted();
    await context.audioWorklet.addModule("/mic-processor.js");
    signal.throwIfAborted();
    signal.removeEventListener("abort", release);
    const source = context.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(context, "language-lock-mic");
    const chunks: Float32Array[] = [];
    let count = 0;
    let stopped = false;
    const timeout = window.setTimeout(() => finish(true), recordingSeconds * 1000);
    function finish(submit: boolean) {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timeout);
      source.disconnect();
      node.disconnect();
      node.port.close();
      release();
      if (!submit) return;
      const samples = new Float32Array(count);
      let offset = 0;
      for (const chunk of chunks) {
        samples.set(chunk, offset);
        offset += chunk.length;
      }
      onFinish(encodeWav(samples, context.sampleRate));
    }
    node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
      const limit = Math.max(0, recordingSeconds * context.sampleRate - count);
      if (limit === 0) return;
      const chunk = data.subarray(0, limit);
      chunks.push(chunk);
      count += chunk.length;
    };
    source.connect(node);
    node.connect(context.destination);
    return { finish };
  } catch (error) {
    signal.removeEventListener("abort", release);
    release();
    throw error;
  }
}
