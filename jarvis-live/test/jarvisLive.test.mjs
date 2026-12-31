import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_LIVE_MODEL, DEFAULT_VOICE, ENGLISH_RULE, LIVE_MODELS,
  buildJarvisConfig, sessionContinuity, withEnglishFirst,
} from "../electron/jarvisLive.mjs";

test("English rule is the first system instruction", () => {
  const { parts } = buildJarvisConfig({ userName: "Dennis" }).systemInstruction;
  assert.equal(parts[0].text, ENGLISH_RULE);
  assert.match(ENGLISH_RULE, /^RESPOND IN ENGLISH\./);
  assert.match(parts[1].text, /Dennis/);
  assert.equal(withEnglishFirst([{ text: "x" }])[0].text, ENGLISH_RULE);
});

test("every session has compression and resumption", () => {
  assert.deepEqual(sessionContinuity(), {
    contextWindowCompression: { slidingWindow: {} }, sessionResumption: {},
  });
  const config = buildJarvisConfig({ handle: "h1", userName: "Dennis" });
  assert.deepEqual(config.sessionResumption, { handle: "h1" });
  assert.deepEqual(config.contextWindowCompression, { slidingWindow: {} });
});

test("defaults: free model, male voice, only the sleep tool", () => {
  assert.equal(DEFAULT_LIVE_MODEL, "models/gemini-4-live");
  assert.ok(LIVE_MODELS.includes(DEFAULT_LIVE_MODEL));
  const config = buildJarvisConfig({ userName: "Dennis" });
  assert.equal(config.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, DEFAULT_VOICE);
  assert.deepEqual(config.tools.flatMap((t) => (t.functionDeclarations || []).map((f) => f.name)), ["go_to_sleep"]);
  assert.ok(config.tools.every((t) => !t.googleSearch));
});
