import { recordingSeconds } from "../data/settings.ts";
import { encodeWav } from "./wav.ts";

export async function record(onFinish: (clip: Blob) => void) {
  const context = new AudioContext();
  let stream: MediaStream | undefined;
  try {
    await context.resume();
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    await context.audioWorklet.addModule("/mic-processor.js");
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
      stream?.getTracks().forEach(track => track.stop());
      void context.close();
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
    stream?.getTracks().forEach(track => track.stop());
    void context.close();
    throw error;
  }
}
