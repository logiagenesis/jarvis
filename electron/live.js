// One Gemini Live session: audio in, audio out, over one WebSocket. Lives in the main process so the key
// never reaches the window. Docs: https://ai.google.dev/gemini-api/docs/live-guide
const URL_BASE = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

class LiveSession {
  constructor({ apiKey, model, voice, system, search = false, functions = [], onToolCall, log, onAudio, onTurnComplete, onInterrupted, onClose, onTranscript }) {
    Object.assign(this, { apiKey, model, voice, system, search, functions, onToolCall, log, onAudio, onTurnComplete, onInterrupted, onClose, onTranscript });
    this.ws = null; this.ready = false;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const t0 = Date.now();
      const ws = new WebSocket(`${URL_BASE}?key=${encodeURIComponent(this.apiKey)}`);
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      let settled = false;
      const fail = (msg) => { if (!settled) { settled = true; reject(new Error(msg)); } };
      ws.onopen = () => {
        ws.send(JSON.stringify({ setup: {
          model: `models/${this.model}`,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { languageCode: 'en-GB', voiceConfig: { prebuiltVoiceConfig: { voiceName: this.voice } } },
          },
          systemInstruction: { parts: [{ text: this.system }] },
          tools: [
            ...(this.search ? [{ googleSearch: {} }] : []),
            ...(this.functions.length ? [{ functionDeclarations: this.functions }] : []),
          ],
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        } }));
      };
      ws.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data)); }
        catch { return; }
        if (msg.setupComplete) {
          this.ready = true; this.log(`[live] connected in ${Date.now() - t0} ms`);
          if (!settled) { settled = true; resolve(); }
          return;
        }
        const sc = msg.serverContent;
        if (sc) {
          for (const p of sc.modelTurn?.parts || []) if (p.inlineData?.data) this.onAudio(p.inlineData.data);
          if (sc.outputTranscription?.text) this.onTranscript?.('jarvis', sc.outputTranscription.text);
          if (sc.inputTranscription?.text) this.onTranscript?.('rory', sc.inputTranscription.text);
          if (sc.interrupted) this.onInterrupted?.();
          if (sc.turnComplete) this.onTurnComplete?.();
        }
        if (msg.toolCall?.functionCalls?.length) this.handleTools(msg.toolCall.functionCalls);
        if (msg.goAway) this.log('[live] server going away: ' + JSON.stringify(msg.goAway));
      };
      ws.onerror = (e) => { this.log('[live] socket error: ' + (e?.message || 'unknown')); fail('Could not reach Gemini'); };
      ws.onclose = (e) => {
        this.ready = false;
        this.log(`[live] closed code=${e.code} reason=${e.reason || '-'}`);
        this.closedBeforeReady = !settled;
        fail(`Gemini closed the connection (${e.code}${e.reason ? ': ' + e.reason : ''})`);
        this.onClose?.(e.code, e.reason, this.closedBeforeReady);
      };
    });
  }

  async handleTools(calls) {
    const functionResponses = await Promise.all(calls.map(async (c) => ({
      id: c.id, name: c.name, response: { result: await this.onToolCall(c.name, c.args || {}) },
    })));
    if (this.ready) this.ws.send(JSON.stringify({ toolResponse: { functionResponses } }));
  }

  sendText(text) {
    if (!this.ready) return;
    this.ws.send(JSON.stringify({ clientContent: { turns: [{ role: 'user', parts: [{ text }] }], turnComplete: true } }));
  }
  sendAudio(b64) {
    if (!this.ready) return;
    this.ws.send(JSON.stringify({ realtimeInput: { audio: { data: b64, mimeType: 'audio/pcm;rate=16000' } } }));
  }
  close() { try { this.ws?.close(); } catch {} this.ready = false; }
}

module.exports = { LiveSession };
