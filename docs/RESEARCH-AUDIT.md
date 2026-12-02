# Jarvis for Rory (Urbanac) — Research Audit
Date: 2 December 2026. Researched live on the web and in Anthropic/Google/Microsoft docs on this date. Sources at the bottom.

## 1. What we're actually building (requirements as stated by Dennis)
1. Rory switches on his PC, clicks the Jarvis icon (or it opens itself), and Jarvis talks. No URLs, no passwords, no daily sign-in.
2. Voice only. Rory doesn't type anything. Speech recognition has to be the best available.
3. Full Google Workspace access: Gmail, Calendar, Contacts, Drive (Urbanac has 5 Workspace licences).
4. Runs on Rory's own Claude account.
5. Later: connect the site-management app Rory wrote himself with Claude.
6. High-end visuals: reflective black glass, no neon.

CORRECTION to my earlier build: v1 was wired for Microsoft 365 mail. Urbanac is on Google Workspace, so that part has to change.

## 2. The film's Jarvis — what it DOES (function only; the screen design belongs to Marvel and won't be copied)
- Speaks naturally, calm, dry British wit, banters, calls him "sir".
- Proactive: speaks up with what matters before being asked.
- Gathers context itself before acting on a complex request; doesn't just follow commands blindly.
- Always on, everywhere: house, lab, car, suit. No logging in.
- Runs Tony's systems for him (house, suits, company), raises alerts, does the research.
What carries over to Rory: proactive morning brief, always available, voice-first, knows his sites/people, acts on email and calendar, alerts him (injury, missing materials, no-show trades).

## 3. Who else has built "Jarvis" — 20 compared
| # | Project | What it is | Voice / brain | What works | What doesn't / watch out |
|---|---|---|---|---|---|
| 1 | ethanplusai/jarvis (GitHub, ~1k stars) | Voice assistant for Claude Code | Runs on the Claude subscription (no API key), Fish Audio voice | Uses the plan he already pays for | macOS only, built for coding |
| 2 | SiddarthShekhar1994/jarvis-assistant | Windows desktop assistant | Your own Claude Code on your claude.ai plan; a scheduled Claude task writes the email brief twice a day | Nothing is sent until you approve a card with a 10-second undo | You type requests; briefing goes via Notion |
| 3 | OpenJarvis (Stanford, open-jarvis) | Local-first personal AI framework | Local models, cloud optional; has a "morning-digest" preset: spoken brief from email + calendar | Ready-made morning brief | Heavy install (Python, Ollama, WSL on Windows); not for a non-IT user |
| 4 | bertrandmbanwi/Jarvis | Python + Next.js + Three.js, 109 tools | Voice, cinematic UI, browser automation | Visuals + tools | Mac only, self-hosted, small project |
| 5 | AlexandreSajus/JARVIS (~530 stars) | Voice → text → LLM → speech in a web UI | Deepgram STT + ElevenLabs TTS | Simple, proven pipeline | Needs separate paid keys |
| 6 | Priler/jarvis (~3k stars) | Offline voice assistant in Rust | Local | Privacy | Simple commands only; README outdated |
| 7 | sukeesh/Jarvis (~3.8k stars) | Personal assistant CLI | Text/voice commands | Long-lived project | Linux/macOS terminal |
| 8 | llm-guy/jarvis | Wake word + local Qwen LLM + TTS | Local | Wake word | Small local model = weaker answers |
| 9 | akshayaggarwal99/jarvis-ai-assistant (~680 stars) | Free open-source dictation app (Wispr Flow clone) | Whisper + Parakeet, local | Free dictation | Mac |
| 10 | AnaaySampat/jarvis | "Hey Jarvis" drives Android phone, PC, TV | Free API tiers | Controls apps | Android-centric |
| 11 | Home Assistant Assist | The most usable open-source voice assistant (smart home) | Wake word ("Hey Jarvis" built in), Whisper/Piper, can use Claude as the brain | Wake word solved | Smart-home focus; Piper voice struggles with money, phone numbers, addresses |
| 12 | OpenVoiceOS | Successor to Mycroft | Local | Privacy, plugins | DIY hardware/Linux |
| 13 | Sid Bharath "How I built Jarvis" | Claude Code life-OS: plans day, triages email, drafts replies | Claude Code + email/calendar | Proves Claude does the brief well | Terminal-based |
| 14 | Arcade + Claude Routines | Hourly voice briefings to Telegram, no code | Claude scheduled routines | Proactive, zero code | Not conversational |
| 15 | Cindy Zhu "Build your own Jarvis with Claude" | Morning-brief skill, read aloud with Fish Audio | Claude + connectors | Rule "draft, never send" | DIY |
| 16 | Claude voice mode (Anthropic) | Built into Claude desktop/web/mobile | Opus/Sonnet/Haiku, hands-free mode, uses Gmail/Calendar/Docs connectors | Already on Rory's account today | Turn-based, standard Claude screen, no custom look |
| 17 | Lindy (commercial) | AI executive assistant, inbox triage, daily brief | Cloud | Broadest automation | G2 4.9 but Trustpilot 1.7 (billing surprises, misfires); credits metered |
| 18 | Martin (commercial) | Voice-first assistant, phone/text/WhatsApp | Cloud | Best voice-first in one test | ~$21–30/mo extra, iOS-centric |
| 19 | alfred_ (commercial) | Flags what needs your answer, morning brief | Cloud | Built around the brief | Another subscription; not voice-first |
| 20 | Gemini in Workspace | Gemini inside Gmail/Calendar | Google | Already in Workspace plans | Click-to-summarise, not a conversation |

### Lessons that repeat across all of them
1. Latency kills it. Every builder says the same: if replies take too long, people stop talking to it.
2. Never let it send on its own. The good ones draft and ask: approval card, undo window, "draft, never send".
3. Short spoken answers. Long histories and long answers confuse it and bore the listener.
4. Speech engines mangle numbers, money and addresses. Test with real Urbanac content.
5. Hardware gadgets (Rabbit R1, Humane AI Pin) failed. Software on devices you already own wins.
6. The successful 2026 builds sit on Claude + connectors + a scheduled morning task, not on custom plumbing.

## 4. Speech-to-text (voice in): best available, December 2026
| Engine | Measured error rate (lower is better) | Notes |
|---|---|---|
| ElevenLabs Scribe v3 | ~1.9–1.95% (Artificial Analysis, Nov 2026) | Most accurate on recorded audio |
| AssemblyAI Universal 3.x Pro / STT-3.7 | 2.2–2.99%; best for live voice agents in their own and Coval's live tests | Best live-streaming accuracy + turn detection |
| OpenAI gpt-transcribe | ~3.3% | |
| Wispr Flow (dictation app) | 3.7% in one independent test; ~97% elsewhere | Works system-wide on Windows: Gmail, WhatsApp Web, anything |
| Google Chirp 3 | ~4.3% | |
| Deepgram Nova-3 | ~5.2% | Fastest, cheapest |
| Chrome built-in speech (what v1 uses) | roughly 90–95% in a quiet room, worse with accents | Free, but the weakest option. Not good enough |

South African accent / Afrikaans: no vendor publishes a South African English score. Research on African code-switched speech shows big error jumps when languages mix (best system ~36% average error on mixed speech). Honest answer: nobody can promise accuracy on Rory's voice until we test it. Plan: record 10 of Rory's real voice notes (site names, suppliers, Afrikaans words) and score the top 3 engines on them before choosing.

## 5. Voice out (text-to-speech)
- ElevenLabs: best voice quality and the biggest voice library (British voices available); slower (~800 ms to first sound in one test).
- Cartesia Sonic: fastest (~40–200 ms), cheaper.
- Claude's own voices (if built inside Claude): 4 voices, no setup, no extra cost.

## 6. Wake word ("Jarvis…" with no click)
- Picovoice Porcupine runs in the browser (Chrome/Edge) and can be trained on "Hey Jarvis". Needs a Picovoice key.
- openWakeWord has a free "hey jarvis" model, but it runs in Python, not in a web page.
- Chrome rule: a page can't play sound until it's been clicked once after it opens. A wake word removes every click after that first one.

## 7. Google Workspace access, with no daily sign-in
- If Urbanac's Google admin creates the app as "Internal" to the urbanac.co.za Workspace, Google does NOT require app verification, even for Gmail and Drive.
- A pure web page can only get 1-hour Google access with no refresh. So no daily sign-in means EITHER:
  a) a small backend that holds a Google refresh token (auth-code flow), OR
  b) Claude's own Google connectors, which Rory connects once inside Claude.
- Claude's Google Workspace connectors (Gmail, Calendar, Drive, plus Docs/Sheets/Slides): search/read mail, draft, send/reply/forward (asks approval by default), labels, calendar events, Drive search/upload/share.
- GAP: Google Contacts isn't in Claude's connector list. Contacts would need our own small connector.

## 8. "Run it on Rory's Claude account": what's possible
- A Claude subscription doesn't include API access, BUT Max, Ultra and Team plans include monthly API credit (Max $100, Ultra $200; Pro gets none).
- NEW, and the big one: a Claude artifact (a page hosted inside Claude) can now:
  - ask Claude directly ("sample"), with no API key
  - call the viewer's own connectors ("mcp"): his Gmail, Calendar, Drive with his own sign-in, tokens never exposed
  - take dictation ("dictation"): Claude's speech-to-text (Chromium and the updated desktop app)
  - speak in a Claude voice ("tts")
  - install as a desktop app from the Claude desktop app, with its own window and icon, global hotkeys, notifications, tray icon ("desktop")
  - keep data between visits ("db")
- Catch: connectors and dictation only work for viewers in the artifact owner's organisation. So the final Jarvis must be published from Rory's own Claude account (I can build and test it in Dennis's account first).
- Not yet verified: whether "ask Claude" from an artifact counts against Rory's plan limits; how good Claude's dictation is on his accent; whether the installed app can start at Windows login.

## 9. Options
A. Jarvis inside Claude (recommended). Black glass interface as a Claude artifact on Rory's account, installed as a desktop app. Brain, Gmail, Calendar, Drive, dictation and voice all come from his Claude plan and connectors. No API key, no Google Cloud project, no server, no daily login. Add a custom Contacts connector later; add Rory's site app as a connector later.
B. Own app (the current GitHub build, rebuilt for Google). Full control: pick the most accurate STT (ElevenLabs Scribe / AssemblyAI), ElevenLabs British voice, wake word. Needs: a backend for Google tokens (Cloudflare Worker or cPanel), an Internal Google OAuth app, an API key (paid from Max/Ultra credit), and paid STT/TTS accounts. Most moving parts.
C. Zero build: Claude desktop app voice mode + Google connectors + a scheduled morning-brief task. Works today, no visuals, turn-based. Use it as the baseline to beat.
Add to any option: Wispr Flow on Rory's PC, so he never types anywhere else either.

## 10. What I'd do next
1. Build Option A in Dennis's account using Dennis's own connectors, to prove it end to end.
2. Score dictation on 10 of Rory's real voice notes (Claude dictation vs ElevenLabs Scribe vs AssemblyAI). If Claude's dictation loses badly, add a paid STT.
3. Move it into Rory's account, connect his Google once, install it as a desktop app.
4. Then: Contacts connector, Rory's site app, wake word.

## Sources
- Claude Google Workspace connectors: https://support.claude.com/en/articles/10166901
- Claude voice mode: https://support.claude.com/en/articles/11101966 and https://claude.com/blog/think-through-hard-problems-in-voice-mode
- API credits on Max/Ultra/Team: https://support.claude.com/en/articles/17154008
- Claude artifact capabilities: from the Claude artifacts tool's own capability descriptions, read 2 Dec 2026
- Google Internal apps, no verification: https://developers.google.com/identity/protocols/oauth2/production-readiness/overview and https://developers.google.com/calendar/auth
- Google browser tokens / refresh tokens: https://developers.google.com/identity/oauth2/web/guides/choose-authorization-model
- STT benchmarks: https://mixpeek.com/curated-lists/best-speech-to-text-apis , https://www.retellai.com/blog/best-speech-to-text-models , https://www.coval.ai/blog/best-speech-to-text-providers-in-2026-independent-benchmarks-and-how-to-choose/ , https://www.assemblyai.com/blog/best-api-models-for-real-time-speech-recognition-and-transcription
- African code-switched ASR: https://arxiv.org/html/2608.26434
- Chrome Web Speech accuracy: https://dev.to/alphashark/browser-speech-recognition-the-web-speech-api-youre-not-using-3gcd
- Wispr Flow: https://whisper-det.pages.dev/reviews/wispr-flow/ , https://docs.wisprflow.ai/articles/4048537120-What-to-expect-from-Flow:-accuracy-and-known-limitations
- TTS: https://futureagi.com/blog/best-text-to-speech-providers-2026/ , https://dev.to/royce_fabbd83cb268312e928/elevenlabs-vs-cartesia-best-voice-ai-api-2026-2dcc
- Wake word: https://picovoice.ai/docs/quick-start/porcupine-web/ , https://home-assistant.io/voice_control/about_wake_word
- Projects: GitHub pages for each repo named in section 3; https://sidbharath.com/blog/how-i-built-jarvis/ ; https://www.arcade.dev/blog/claude-routines-arcade-gateways/ ; https://cindyzhu.com.au/guides/build-your-own-jarvis-with-claude.html ; https://www.usecarly.com/blog/lindy-ai-review/ ; https://arahi.ai/blog/best-ai-personal-assistants-2026 ; https://get-alfred.ai/blog/best-ai-assistant-like-jarvis ; https://www.usecarly.com/blog/open-source-ai-assistant/ ; https://community.home-assistant.io/t/my-journey-to-a-reliable-and-enjoyable-locally-hosted-voice-assistant/944860 ; https://devpost.com/software/jarvis-ai-voice-assistant-9thbu3
- Film Jarvis function: https://medium.com/@danieljsmit/iron-man-jarvis-capabilities-3fc263395d9e ; https://en.wikipedia.org/wiki/J.A.R.V.I.S.
