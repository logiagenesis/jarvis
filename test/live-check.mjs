// Proof test, run by Claude on Dennis's laptop: does Gemini Live accept the key, answer in the chosen voice,
// and call a tool? Writes what Jarvis said to test/greeting.wav so a human can listen to it.
// Usage: node test/live-check.mjs  (reads the key from the GEMINI_KEY environment variable)
import fs from 'node:fs';
const key = process.env.GEMINI_KEY; const voice = process.env.VOICE || 'Charon';
if (!key) { console.error('GEMINI_KEY not set'); process.exit(2); }
const ws = new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=' + key);
const t0 = Date.now(); const ms = () => Date.now() - t0;
let audio = [], firstAudio = 0, step = 0;
const done = (code, msg) => { console.log(msg); try { ws.close(); } catch {} ; setTimeout(() => process.exit(code), 200); };
setTimeout(() => done(1, 'FAIL: timed out after 40s'), 40000);
ws.onopen = () => ws.send(JSON.stringify({ setup: {
  model: 'models/gemini-3.1-flash-live-preview',
  generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
  systemInstruction: { parts: [{ text: 'You are Jarvis, a calm British butler voice assistant for Rory. Use get_schedule for anything about his day.' }] },
  tools: [{ functionDeclarations: [{ name: 'get_schedule', description: "Rory's calendar for a day", parameters: { type: 'OBJECT', properties: { day: { type: 'STRING' } } } }] }],
  outputAudioTranscription: {},
} }));
ws.onmessage = async (ev) => {
  const m = JSON.parse(typeof ev.data === 'string' ? ev.data : await ev.data.text());
  if (m.setupComplete) { console.log(`setupComplete at ${ms()} ms`); ws.send(JSON.stringify({ realtimeInput: { text: 'Say: Good morning, Rory. Then ask if he would like his briefing.' } })); return; }
  if (m.toolCall) {
    const fc = m.toolCall.functionCalls[0]; console.log(`toolCall ${fc.name} ${JSON.stringify(fc.args)} at ${ms()} ms`);
    ws.send(JSON.stringify({ toolResponse: { functionResponses: [{ id: fc.id, name: fc.name, response: { result: { events: [{ title: 'TEST EVENT site meeting', start: '10:00' }] } } }] } }));
    return;
  }
  const sc = m.serverContent; if (!sc) return;
  for (const p of sc.modelTurn?.parts || []) if (p.inlineData) { if (!firstAudio) { firstAudio = ms(); console.log(`first audio at ${firstAudio} ms`); } audio.push(Buffer.from(p.inlineData.data, 'base64')); }
  if (sc.outputTranscription?.text) process.stdout.write('[said] ' + sc.outputTranscription.text + '\n');
  if (sc.turnComplete) {
    step++;
    if (step === 1) {
      const pcm = Buffer.concat(audio); const h = Buffer.alloc(44);
      h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
      h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
      fs.writeFileSync(new URL('./greeting.wav', import.meta.url), Buffer.concat([h, pcm]));
      console.log(`turn 1 done: ${(pcm.length / 48000).toFixed(1)} s of audio saved to test/greeting.wav`);
      audio = []; ws.send(JSON.stringify({ realtimeInput: { text: 'What is on my calendar today?' } }));
    } else done(0, `turn 2 done at ${ms()} ms — PASS`);
  }
};
ws.onclose = (e) => { if (step < 2) done(1, `FAIL: closed ${e.code} ${e.reason}`); };
