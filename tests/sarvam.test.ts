import assert from "node:assert/strict";
import { test } from "node:test";
import { linesFor, rooms } from "../data/story.ts";
import { POST } from "../app/api/turn/route.ts";
import { encodeWav } from "../lib/wav.ts";

for (const [language, name] of [["mr-IN", "Marathi"], ["kn-IN", "Kannada"]] as const) {
  test(`Room 1 sends bounded ${name} audio through Saaras and Prism`, async context => {
    const lines = linesFor(language);
    context.mock.method(globalThis, "fetch", async (address: string, request: RequestInit) => {
      assert.equal((request.headers as Headers).get("api-subscription-key"), "local-test-placeholder");
      if (address.endsWith("/speech-to-text")) {
        const data = request.body as FormData;
        assert.equal(data.get("language_code"), language);
        assert.equal(data.get("model"), "saaras:v4");
        assert.ok(data.get("file") instanceof Blob);
        return Response.json({ transcript: lines.water.native });
      }
      assert.equal(address, "https://api.sarvam.ai/v2/systemone");
      const data = JSON.parse(request.body as string);
      assert.equal(data.model, "sarvam-prism");
      assert.equal(data.state.target_goal, rooms[0].goal);
      assert.equal(data.state.language, name);
      assert.match(data.questions.targetLanguage.instructions, new RegExp(name));
      return Response.json({ answers: { intent: { noul: .91 }, targetLanguage: { noul: .95 }, polite: { noul: .89 }, rude: { noul: .01 }, natural: { noul: .93 } } });
    });
    const oldKey = process.env.SARVAM_API_KEY;
    process.env.SARVAM_API_KEY = "local-test-placeholder";
    try {
      const form = new FormData();
      form.set("room", "0");
      form.set("language", language);
      const signal = Float32Array.from({ length: 32_000 }, (_, index) => 0.1 * Math.sin(index / 10));
      form.set("audio", encodeWav(signal, 16_000), "test.wav");
      const response = await POST(new Request("http://localhost/api/turn", { method: "POST", body: form }));
      assert.equal(response.status, 200);
      const result = await response.json();
      assert.equal(result.transcript, lines.water.native);
      assert.deepEqual(result.reply, { fixed: "bottle" });
      assert.equal(result.passed, true);
      assert.deepEqual(result.timings.map((timing: { product: string }) => timing.product), ["Saaras", "Sarvam Prism"]);
    } finally {
      if (oldKey === undefined) delete process.env.SARVAM_API_KEY;
      else process.env.SARVAM_API_KEY = oldKey;
    }
  });
}
