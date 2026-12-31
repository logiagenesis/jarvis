// Jarvis-specific Gemini Live settings. Pure functions so they can be tested
// without Electron, a microphone or a key.

// gemini-4-live is free on the free tier in every Google page checked on
// 2026-12-31. gemini-live-1 is newer, but Google's own docs disagree about
// whether it needs a paid key, so it is selectable and never the default.
export const DEFAULT_LIVE_MODEL = "models/gemini-4-live";
export const LIVE_MODELS = [
  DEFAULT_LIVE_MODEL,
  "models/gemini-live-1",
  "models/gemini-3.8-live",
];
export const DEFAULT_VOICE = "Charon";
// Five minutes for now: until clap-to-wake exists, a short standby timer looks
// exactly like the old "he went silent" fault.
export const DEFAULT_AUTO_SLEEP_SECONDS = 300;

// Must be the FIRST thing in the system instruction. The "RESPOND IN..."
// wording is from Google's Live API best-practices page.
export const ENGLISH_RULE = [
  "RESPOND IN ENGLISH. YOU MUST RESPOND UNMISTAKABLY IN ENGLISH.",
  "The user speaks English with a South African accent. Background noise, echo or an unclear word can look like another language: it is not. Never switch language, and never answer in the language you think you heard.",
  "If you did not understand, say so briefly in English and ask the user to repeat it.",
].join("\n");

// Without compression Google ends audio sessions after 15 minutes. Resumption
// carries the conversation over the ~10 minute connection limit.
export function sessionContinuity(handle = null) {
  return {
    contextWindowCompression: { slidingWindow: {} },
    sessionResumption: handle ? { handle } : {},
  };
}

export function withEnglishFirst(parts) {
  return [{ text: ENGLISH_RULE }, ...parts];
}

export function jarvisPersona(userName) {
  return [
    `You are Jarvis, ${userName}'s personal voice assistant.`,
    "Voice: a calm, composed British man with a light dry wit. Keep that accent and manner throughout.",
    "The user only hears you and reads nothing. Speak in short natural sentences. Never read out lists, links, symbols or formatting.",
    "You are not connected to email, calendar, contacts, files or the internet yet. If asked for any of those, say so in one sentence. Never invent messages, appointments, news or results.",
    `When ${userName} clearly ends the conversation or asks you to sleep, call go_to_sleep before speaking, then say one short goodbye.`,
    "Messages beginning with SYSTEM_EVENT_ come from the app, not the user. Follow them and never read them aloud.",
  ].join("\n");
}

export function buildJarvisConfig({ handle = null, voice, userName }) {
  return {
    responseModalities: ["AUDIO"],
    speechConfig: {
      voiceConfig: { prebuiltVoiceConfig: { voiceName: voice || DEFAULT_VOICE } },
    },
    ...sessionContinuity(handle),
    // Used internally (idle timer, goodbye detection). Never shown on screen.
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    tools: [
      {
        functionDeclarations: [
          {
            name: "go_to_sleep",
            description:
              "End the voice session when the user clearly ends the conversation or asks Jarvis to sleep. Call BEFORE saying goodbye. Do not call when a farewell is only quoted or discussed.",
            parameters: { type: "object", properties: {} },
          },
        ],
      },
    ],
    systemInstruction: { parts: withEnglishFirst([{ text: jarvisPersona(userName) }]) },
  };
}
