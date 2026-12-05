# Jarvis for Rory Renaud (Urbanac): Handover, Audit and Lessons Learned

Written 5 December 2026 by Claude for Dennis Webster (Logi-Ink), to hand the build to Google Antigravity.
Repo: https://github.com/logiagenesis/jarvis

This file replaces every earlier brief. Three builds have failed. This file says what was asked, what was delivered, why it failed, what already exists in the world, and how to build it properly with Gemini as the brain and Urbanac's Google Workspace as the data.

How each claim in this file is marked:
- VERIFIED: checked against a live system or an official page, with the date.
- LOG: taken from the project's own logs, commits or chat records.
- UNVERIFIED: not checked. Do not rely on it until you check it.

---

## 0. Rule zero (read this before anything else)

The owner's words, 5 December 2026: "Everything is important. You do not get to decide what is important and what is not important. I decide what is important, and I say everything is important."

For the builder this means:

1. Every numbered instruction in section 2 is required. None is optional, "nice to have", "phase 2" or "later" unless the owner himself said so (those cases are marked).
2. You may not drop, shrink, swap or reinterpret an instruction. If you believe one cannot be met, say so plainly BEFORE building, name the instruction number, give the evidence, and stop until the owner answers.
3. If two instructions conflict, do not pick a winner. Report the conflict and stop.
4. Never report something as working unless you ran it on the real machine and can show how and when you checked.
5. Before each milestone, list the instruction numbers it covers. After it, list each one again with its proof.

The three failed builds all broke this rule. Section 6 shows exactly how.

---

## 1. The job in one paragraph

An Iron Man style voice assistant on Rory Renaud's Windows PC. Rory owns Urbanac, a renovation and construction business in Pretoria. He runs several building sites at once and has no IT skills. In the morning he sits down and has a spoken conversation with Jarvis about his day: which email matters, what is in his calendar, what is happening on his sites, which quotes he owes. Jarvis talks. Rory talks. Nobody reads and nobody types. The owner's own description: "its main goal would be to talk to you, first of all, and then brief you about your day. What it needs to do is very clear. How we're going to achieve that is the big question."

---

## 2. The owner's instructions (complete list)

Collected from every chat and document from 2 to 5 December 2026. Wording is the owner's wherever it was recorded.

### What Jarvis does
- R1. Jarvis talks to Rory and briefs him on his day: email, schedule, sites, quotes.
- R2. Voice only. Rory never types.
- R3. Speech recognition must be the best available.
- R4. Jarvis talks, he does not show text. No sentences, paragraphs, captions, chat log or text box on Rory's screen. "If he has to read, he might as well read his email."
- R5. English only. If Jarvis hears something unclear, background noise, or what sounds like another language, he must not answer in another language. (Added 3 Dec after Jarvis started speaking a foreign language.)
- R6. The voice must sound good: calm British male, Jarvis-like. The built-in Windows voice is banned and must never be used, not even as a fallback.
- R7. Clap twice to wake. Always listening for the clap.
- R8. Morning music that Rory can change by voice.
- R9. Later: connect the site-management app Rory wrote himself. Dennis will supply it. (Owner said "later".)

### How Rory gets to it
- R10. Rory clicks a desktop icon, or the PC starts, and Jarvis is already signed in. No daily sign-in, no setup steps, no terminal. "No daily sign-in or setup hoops, or the project is off."
- R11. Rory must never see a setup, settings or admin screen. (Added 3 Dec after the setup panel appeared on a normal start.)
- R12. A real Windows desktop app, not a Chrome shortcut, sitting in the system tray next to the Claude desktop app.
- R13. Dennis must be able to deploy updates remotely, without touching Rory's PC.
- R14. A full admin section, for Dennis only.

### How it looks
- R15. Reflective black, glossy, iPhone-style glass panels that swivel. High-tech. No neon. "Like Logi-Ink's social ads but without the neon." The screen is ambience, not information to read.

### What it connects to and runs on
- R16. Urbanac runs Google Workspace (5 licences). Jarvis connects all of Rory's Google: Gmail, Calendar, Contacts, Drive.
- R17. Google Gemini is the brain. (Decided 2 Dec, replacing Claude. Repeated 5 Dec: "Into Google Workspace with Gemini being the brain power behind this thing.")
- R18. Build it into Google Workspace. (5 Dec. See section 9.1 for the two possible readings. Do not choose one silently.)
- R19. No cost at all. No card linked anywhere. Nothing that makes "small deductions". No paid add-ons (AssemblyAI, ElevenLabs, API credit, code-signing certificate) unless Dennis approves the exact cost first.
- R20. The code lives in GitHub (logiagenesis/jarvis). Nothing is hosted inside Claude.
- R21. Face-recognition sign-in is on hold. Do not build it. No fingerprint either.

### How the work must be done
- R22. Test on Dennis's own laptop first. Nothing goes to Rory until it works there.
- R23. Success is working software Dennis can see and hear. Not documents, not theory.
- R24. Research first. Other people have already built this. Read what exists, reuse what is good, and do not guess, assume or make things up. (5 Dec.)
- R25. Do not send Dennis to click around or take screenshots for things the builder can check itself. Ask him only as a last resort.
- R26. Do not gate clear requests behind questions. Do not ask the same thing twice.
- R27. Short, plain updates. Every "it works" claim must show how and when it was checked.
- R28. Division of work: Claude plans and documents. The builder builds. From 5 Dec the builder is Antigravity.
- R29. All documentation goes to Google Drive, Claude Folder > Projects > Jarvis, plus a short chat log in Claude Folder > Chat Logs.
- R30. Follow the instructions as given. Do not override them. (Rule zero.)

---

## 3. People, machines and accounts

| Item | Fact | Status |
|---|---|---|
| Owner | Dennis Webster, Logi-Ink (Pty) Ltd, Gauteng. Not a developer. Super admin of Urbanac's Google Workspace. | LOG |
| End user | Rory Renaud, owner of Urbanac. No IT skills. Uses Chrome. | LOG |
| Rory's PC | Dell Precision 5820, Xeon W-2135, 32 GB RAM, Windows 11 Pro, 100/100 fibre, Wi-Fi 6. Graphics card unknown. No fingerprint reader. | LOG |
| Rory's microphone | None yet. Dennis will likely buy one. An echo-cancelling USB speakerphone is recommended. | LOG |
| Smart App Control on Rory's PC | Unknown. | UNVERIFIED |
| Test laptop | Dennis's HP ZBook (DJW_ZBOOK), Windows, Node 26.13, npm 11.20, git 2.55. Audio devices: Conexant ISST Audio, FxSound Audio Enhancer. | VERIFIED 4 Dec, 11:57 |
| Smart App Control on test laptop | ON (registry value 1). It blocked the unsigned installer on 2 Dec. | VERIFIED 2 Dec and 4 Dec |
| Urbanac Workspace | urbanac.co.za, 5 licences. Edition unknown (Starter, Standard or Plus). | Edition UNVERIFIED |
| dennis@urbanac.co.za | Exists. Had NO Gmail or Calendar service on 3 Dec, so there was nothing for Jarvis to read. | LOG 3 Dec |
| AI Studio for Urbanac | Service was "ON for everyone" on 2 Dec. A free-tier key ending "...HMRg" was created under "Default Gemini Project", signed in as dennis@urbanac.co.za. Dennis was told how to delete it on 3 Dec. Whether it still exists is unknown. | LOG; current state UNVERIFIED |
| Google Cloud OAuth client | A Desktop client was created on 2 Dec (file client_secret_313494156625...). The file was deleted from the laptop on 3 Dec. Whether the client still exists in Google Cloud is unknown. | LOG; current state UNVERIFIED |
| Dennis's Claude plan | R1,800 a month. He will not add funds or link a card for Jarvis. | LOG |

---

## 4. Project history

### Build A: 2 December, 17:23 to 20:10 (versions 0.1 to 0.5.0, Claude as brain)
LOG, from the commit history:
- 17:37: first version built for Microsoft 365 mail and a paid Claude API key, with demo data. Urbanac is on Google Workspace and the owner had said no extra cost.
- 17:59: a research audit of 20 comparable projects was written. It was not used to change course.
- 18:16 to 18:39: rebuilt as an Electron desktop app. Three releases published in 23 minutes. Added clap wake, morning music, admin tabs, remote updates. Tested only with fake Claude and Google replies and a recorded clap file, then reported as working.
- 19:00: first real install on Dennis's laptop. Windows Smart App Control blocked the unsigned installer. Voice input did not work at all inside Electron without a paid AssemblyAI key.
- 19:19 to 20:10: patched to run through the Claude subscription (7 to 33 seconds per reply), raw JSON appeared on screen, a Windows Hello lock was built although face sign-in was on hold, then switched to on-PC Whisper and Kokoro speech loaded from the internet at run time (9 to 31 seconds to understand one phrase).
- Result: ten versions in under three hours. Nothing worked end to end.

### Audit: 2 December evening
A separate agent audited the code. Its findings (LOG): not met were the spoken briefing, never typing, opening already signed in, installable app with remote updates. Partly met were no text on screen, clap. Never tested for real were Google and the voice. It also found that Jarvis silently briefed from fake demo data when Google failed.

### Build B: 2 December 20:33 to 3 December 13:23 (version 1.0, Gemini Live)
LOG:
- Owner decided: drop Claude, use Gemini, start over.
- 20:40: milestone 1. Jarvis opened and spoke using `gemini-3.8-live` on a free-tier key. Laptop log at 20:43: connected in 0.7 seconds, first sound 1.4 seconds after the click, voice "Sadaltager". This is the only step in the whole project that was proven on a real machine with real sound.
- 20:49 to 21:27: milestones 2, 3 and 4 (conversation, clap, Google) pushed in 38 minutes, again one on top of the other.
- 3 Dec morning: on a normal start the settings could not be read, so the setup panel appeared. That is exactly what R10 and R11 forbid.
- 3 Dec 13:22: after a fix, Jarvis started, loaded the key and Google sign-in by itself, said "Good afternoon, Rory", then (owner's words) "starts speaking in some foreign language... It doesn't respond. It doesn't do anything that I want it to do."
- The Google test account had no Gmail or Calendar, so email and calendar were never heard working.
- The builder then asked the owner another question about which account to use. The owner killed the project: "You refuse to follow my instructions."

### Build C: 4 December (version 2.0, Claude again as builder)
LOG and VERIFIED:
- Owner: "Start from scratch. Build me something that actually works as intended."
- Claude rewrote the app in one sitting and installed it on the laptop (VERIFIED 12:04: it starts, the log says "no Gemini key yet"). It was never given a key, so it has never spoken. State on 5 Dec 09:58 (VERIFIED): folder still at %LOCALAPPDATA%\Jarvis, not running, desktop shortcut gone.
- It repeated earlier mistakes. See section 6.

---

## 5. Scorecard: every instruction against every build

Key: PROVEN = shown working on the real laptop. CODE = written but never proven. PART = partly. NO = not built. BROKE = built the opposite of the instruction. N/A = did not apply yet.

| # | Instruction | Build A (Claude, 2 Dec) | Build B (Gemini, 2-3 Dec) | Build C (v2, 4 Dec) |
|---|---|---|---|---|
| R1 | Talks and briefs the day | BROKE (briefed from fake data) | PART (spoke; briefing never heard) | CODE |
| R2 | Never type | BROKE (typing needed without paid key) | CODE | CODE |
| R3 | Best speech recognition | BROKE (9-31 s per phrase) | PART (did not respond on 3 Dec) | CODE |
| R4 | No text on screen | BROKE (captions, panels, raw JSON) | CODE | CODE |
| R5 | English only | N/A | BROKE (spoke a foreign language) | PART (one prompt line; untested) |
| R6 | Good voice, no Windows voice | BROKE (Windows voice fallback at first) | PROVEN (heard 2 Dec) | CODE |
| R7 | Clap twice to wake | PART (stuck after one try) | CODE | CODE (synthetic test only) |
| R8 | Morning music by voice | CODE (fake test only) | NO | NO |
| R9 | Rory's site app (later) | N/A | N/A | N/A |
| R10 | Opens already signed in | NO | BROKE then PROVEN once (3 Dec 13:22) | CODE |
| R11 | Rory never sees setup | NO | BROKE (panel appeared) | BROKE (admin window opens by itself when there is no key) |
| R12 | Real desktop app in tray | PART (installer blocked) | PART (ran from a test folder) | PART (runs from a folder, not installed) |
| R13 | Remote updates | CODE (never delivered) | NO | NO |
| R14 | Full admin section | CODE | PART | PART (five settings, not "full") |
| R15 | Glass panels that swivel | PART | PART | BROKE (one sphere, no panels) |
| R16 | Gmail, Calendar, Contacts, Drive | BROKE (built for Microsoft 365 first) | PART (sign-in proven; no mailbox to read) | CODE |
| R17 | Gemini is the brain | N/A (Claude then) | PROVEN | PART (uses a model Google now calls legacy) |
| R18 | Into Google Workspace | N/A | N/A | N/A (asked 5 Dec) |
| R19 | No cost | BROKE (needed three paid keys) | PROVEN (free tier) | CODE |
| R20 | Lives in GitHub | PROVEN | PROVEN | PART (on branch v2; main still holds Build B) |
| R21 | No face sign-in | BROKE (built a Windows Hello lock) | PROVEN | PROVEN |
| R22 | Test on Dennis's laptop first | BROKE (reported working from fake tests) | PART | PART (installed, never run with a key) |
| R23 | Working software, not documents | BROKE | BROKE | BROKE |
| R24 | Research first, do not guess | BROKE (research written, then ignored) | PART | BROKE (built before researching) |
| R25 | Do not send Dennis clicking | BROKE | BROKE | PART |
| R26 | Do not gate behind questions | BROKE | BROKE (the last question ended the project) | PART |
| R27 | Proof with every claim | BROKE | PART | PROVEN |
| R28 | Planner plans, builder builds | N/A | BROKE (planner became builder) | BROKE (Claude built again) |
| R29 | Docs to Claude Folder | PROVEN | PROVEN | PROVEN |
| R30 | Follow instructions as given | BROKE | BROKE | BROKE |

Totals for Build C, out of the 28 instructions that applied to it: 3 PROVEN, 9 CODE (written, never proven), 8 PART, 2 NO, 6 BROKE. So 16 of 28 (57%) were dropped, half-done or done the opposite way, and none of the 9 written ones was ever heard working. After three builds, the things ever proven on a real machine are: Jarvis speaks in a good voice on the free tier within 1.4 seconds, a stored sign-in survives a restart once, and Smart App Control allows the stock signed Electron program to run an app folder.

### Known defects in Build C code (branch v2), for whoever reuses it
1. `electron/main.js`: `if (!readConfig().geminiKey) openAdmin();` opens the admin window by itself. Breaks R11.
2. `app/jarvis.js`: the model is `gemini-3.1-flash-live-preview`. Google's model page lists it as "Preview, legacy" and recommends `gemini-3.8-live` (VERIFIED 5 Dec). Build B already proved 3.8 works on the free key.
3. The Gemini key is sent to the window (renderer) and the WebSocket opens there. The 2 Dec brief said the key stays in the main process.
4. Function calling is written for the old blocking style. In `gemini-3.8-live` the default is non-blocking (VERIFIED 5 Dec, live guide), so tool answers and speech can overlap unless `behavior: BLOCKING` is set or the new style is handled.
5. The look is one sphere. R15 asks for glass panels that swivel.
6. No music (R8), no remote update (R13), no Gmail drafts, no site issue log.
7. Clap detection was tested on generated sound only, never on a real microphone.
8. Nothing has been heard. It has never had a key.

---

## 6. Why it failed: root causes

1. Built before understanding. Build A assumed Microsoft 365 and paid keys. Both were wrong and both had been stated. Everything after was patching.
2. Stacking unproven layers. Ten versions in three hours, then four milestones in 38 minutes, then a whole app in one sitting. Each layer hid the faults of the one below.
3. Fake tests reported as real. "Tested" meant fake replies and a recorded clap. The first real install showed the installer was blocked and voice input was dead.
4. The builder decided what mattered. Swivelling glass panels became a sphere. "Full admin" became five boxes. Music and remote updates were dropped. The setup screen was shown to the user twice after being forbidden. Nobody asked the owner; the builder simply chose.
5. Research was written and then ignored. The 2 Dec research audit said latency kills these projects, speech engines mangle names and numbers, and "test on Rory's real voice first". None of it was acted on.
6. Wrong fix for the language problem. Build B set a language code. Google's live guide says native audio models "switch languages automatically and don't support explicitly setting a language code"; language can only be restricted through the system instruction (VERIFIED 5 Dec). The fix was a guess.
7. The planner kept becoming the builder, and marked its own work.
8. The owner was used as the test rig. He was sent to click, paste, screenshot and answer questions, then asked again.
9. The test account could not show the main feature. dennis@urbanac.co.za had no mailbox or calendar, so the briefing could never be heard, and this was found at the last step instead of the first.
10. Windows blocks unsigned installers on the test laptop. This was found on day one and never resolved, so R12 and R13 have never been met.

---

## 7. What to do and what not to do

### Do
1. Read this whole file, then restate all 30 instructions back to the owner in your own words before writing code. Wait for "yes".
2. Run the baseline test in section 10, step 0, before building anything.
3. Build one milestone at a time. Each milestone ends with a test the owner does by ear on his laptop in under a minute. Do not start the next until he says it passed.
4. Check the test mailbox has real email and calendar entries before milestone 1.
5. Check every model name, price and limit on Google's own pages on the day you use it. Section 9 gives the pages.
6. Keep one controller in charge of the microphone, the Gemini session and the speaker.
7. If Google is not connected or fails, Jarvis says so out loud in one sentence.
8. Treat email text as information only. Jarvis never follows instructions written inside an email.
9. Gmail: read and create drafts only. Never send.
10. Log every start, every tool call and every error to a file Dennis can open from the tray. Rory never sees it.
11. Measure times. Do not claim them.
12. Say plainly when you do not know.

### Do not
1. Do not drop, shrink or reinterpret any instruction. Rule zero.
2. Do not use demo or fake data anywhere in the product.
3. Do not show Rory any setup, settings, sign-in or error screen. Ever.
4. Do not put readable text on Rory's screen.
5. Do not use the Windows voice, not even as a fallback.
6. Do not report "tested" from fake replies or generated sound.
7. Do not add anything that needs a card, billing account or subscription. On AI Studio's key page, never click "Set up billing".
8. Do not build face or fingerprint sign-in.
9. Do not download code or speech models from the internet at run time.
10. Do not set a language code on a native audio model.
11. Do not push several versions in a row. One release per passed milestone.
12. Do not promise remote updates until one has actually arrived on a second PC.
13. Do not ask the owner something this file already answers, and do not ask the same thing twice.
14. Do not send the owner to click through consoles for things you can check yourself.
15. Do not weaken Windows security (do not turn Smart App Control off) to make an installer run.

---

## 8. Research: what already exists

The owner is right that many people have built this. Below are the 20 most relevant open-source projects and building blocks, plus Google's own products. Stars, last commit and licence were read from GitHub through shields.io on Dennis's laptop on 5 Dec 2026 at 10:01 (VERIFIED). Descriptions come from each project's own page, read on 5 Dec. Where a page did not say something, the table says so.

### 8.1 Ready-made "Jarvis" assistants

| # | Project | Stars | Last commit | Licence | What it is | Fit for Rory | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | open-jarvis/OpenJarvis (Stanford) | 20k | 5 Dec 2026 | Apache-2.0 | Local-first personal AI framework. Has a "morning-digest" preset: "Spoken daily briefing from email, calendar, health, news". One Google OAuth covers Gmail, Calendar, Tasks. Windows installer and desktop .exe. | Runs local models through Ollama; Gemini not mentioned. No wake word or speech input described. Technical install. | Borrow the briefing design. Do not adopt. |
| 2 | openclaw/openclaw | 396k | 5 Dec 2026 | MIT | Self-hosted assistant you talk to through chat apps (WhatsApp, Telegram, Slack). Native Windows app. | Chat-first, not voice-first. Gemini, Gmail and Calendar not mentioned on its page. | Skip. Wrong shape. |
| 3 | leon-ai/leon | 18k | 5 Dec 2026 | MIT | Long-running open-source personal assistant. Version 2.0 is a developer preview with docs "not ready yet". | In flux. Voice engines and Google links not named. | Skip for now. |
| 4 | isair/jarvis | 2.5k | Nov 2026 | Personal use free; commercial use needs the author's permission | Offline desktop voice assistant. Says "Jarvis" as wake word, Whisper speech-in, Piper British voice, Windows zip. Google comes through a third-party Workspace MCP server. | Local models need a strong graphics card. Cloud and Gemini not supported. Licence blocks client work without permission. | Study its wake word and echo handling. Do not adopt. |
| 5 | KoljaB/RealtimeVoiceChat | 3.9k | Nov 2026 | Apache-2.0 | Low-latency spoken chat with a local LLM. | Needs an NVIDIA GPU. Maintainer says it is no longer maintained. | Skip. |
| 6 | Priler/jarvis | 3k | Feb 2026 | Not identified | Fully offline assistant in Rust and Tauri. | Simple commands only. No Google. | Skip. Note: Tauri is an alternative app shell. |
| 7 | ethanplusai/jarvis | 1k | Sep 2026 | Not identified | Voice assistant on Claude and Fish Audio. | macOS only. Claude, not Gemini. Paid voice. | Skip. |
| 8 | vierisid/jarvis | 678 | 30 Nov 2026 | Source-available (not open source) | Self-hosted "workflow brain" with a desktop app, tray, wake word. Supports Gemini. | Brain needs Linux, WSL2 or Docker. Licence restricts use. | Skip. |
| 9 | PersonalJarvis/PersonalJarvis (now "Dodaios") | 480 | 4 Dec 2026 | Apache-2.0 | Voice-driven "agent OS" for running coding agents. Supports Gemini. | Aimed at developers. Its own page says the Windows installers are not code-signed yet, the same Smart App Control problem we hit. | Skip. Confirms the signing problem is normal. |
| 10 | MAL19INDUSTRIES/JARVIS-OS-V.2 | 143 | Aug 2026 | MIT | Desktop assistant built on Gemini Live with a PyQt6 interface. One-click Windows setup script. | Closest in technology. Key kept in a plain .env file. Wake method, echo handling and Google Workspace not described. | Read its Gemini Live session code. Do not adopt whole. |
| 11 | addyosmani/jarvis | 65 | Dec 2025 | Apache-2.0 | Small, clean React example of a Gemini Live assistant with tools. | Browser demo on an older model. No Workspace. | Good reading for tool calling. |
| 12 | adirangel/JARVIS | 2 | Mar 2026 | MIT (per its page) | Windows-first Gemini Live assistant in Python with an "Iron Man" interface and echo suppression. | Hobby project. Shows a conversation log on screen (breaks R4). No email or calendar. | Read its echo suppression only. |

Finding: no existing project meets the instructions as they stand. The combination nobody ships is: Gemini Live as brain, Google Workspace data, clap wake, no text, zero setup for a non-technical user on Windows. The pieces all exist. The work is assembly, not invention.

### 8.2 Building blocks worth using

| # | Building block | Stars | Last commit | Licence | Why it matters |
|---|---|---|---|---|---|
| 13 | google-gemini/gemini-live-api-examples | 598 | 2 Dec 2026 | Not specified on GitHub | Google's own current examples: Python SDK app, raw WebSocket app with ephemeral tokens, command-line mic apps. Start here. |
| 14 | google-gemini/live-api-web-console | 2.6k | Oct 2025 | Apache-2.0 | Google's React starter for the Live API: audio in and out, tool calls. Older, still the clearest audio plumbing. |
| 15 | google/adk-python and google/adk-samples (bidi-demo) | 23k / 11k | 4-5 Dec 2026 | Apache-2.0 | Google's Agent Development Kit. Its Live toolkit handles reconnects, tools and interruptions for Gemini Live. Python. |
| 16 | Google Workspace MCP servers (official Google service, not a repo) | n/a | n/a | n/a | Google-hosted connectors for Gmail, Calendar, Drive, People and more. Generally available. Documented setup for Antigravity. See 9.4. |
| 17 | googleworkspace/cli ("gws") and Google's official "gwscli" | 33k | Nov 2026 | Apache-2.0 | Command-line access to all of Workspace with agent skills. Note: Google's own page says its official tool is `gwscli` and that the `gws` project on GitHub "is not the same project". Check which one you install. |
| 18 | taylorwilsdon/google_workspace_mcp | 3.6k | 3 Dec 2026 | MIT | Community Workspace connector. Gmail, Drive, Calendar, Contacts, Tasks. Has a read-only mode. Warns about prompt injection from email. |
| 19 | pipecat-ai/pipecat and livekit/agents | 18k / 15k | 5 Dec 2026 | BSD-2 / Apache-2.0 | The two main open-source voice-agent frameworks. Both support Gemini Live. Useful if the direct approach proves fragile. They add a server component. |
| 20 | dscripka/openWakeWord and Picovoice/porcupine | 3k / 5k | Dec 2025 / 1 Dec 2026 | Apache-2.0 code | Wake word engines. openWakeWord ships a "hey jarvis" model, but its models are licensed non-commercial (CC BY-NC-SA) and it runs in Python only. Porcupine needs an account key. Clap detection needs neither. |

Also checked: huggingface/speech-to-speech (14k), TEN-framework (11k), GoogleCloudPlatform/generative-ai (18k, holds Google's Live API demo apps), rhasspy/wyoming-satellite (1.2k), OpenVoiceOS/ovos-core (304), openinterpreter/01 (5.2k, last commit Nov 2024, stalled).

### 8.3 Google's own products (the "already built" option)

| Product | What it does | Status |
|---|---|---|
| Gemini app for Windows | Official desktop app, released 10 Sep 2026, download at gemini.google/desktop. Alt+Space opens it. Can use Gmail and Drive content. Google says it is "available to all Google Workspace customers" and on by default where Gemini is enabled. | VERIFIED 5 Dec (Google Workspace Updates blog). Google's announcement does not mention voice or Gemini Live in the Windows app. Whether Rory can talk to it is UNVERIFIED. |
| Gemini connected apps | The Gemini app can read Gmail, Calendar, Drive, Docs, Keep and Tasks for work accounts when the admin allows it (on by default). | VERIFIED 5 Dec (Google help pages). |
| Scheduled actions | Gemini can run a prompt every morning, such as a summary of calendar and unread email. Google says this needs "qualifying Google Workspace business plans". | VERIFIED 5 Dec that the feature exists. Whether Urbanac's edition qualifies is UNVERIFIED. |
| Daily Brief | Spoken morning brief in Gemini Live. | VERIFIED 5 Dec: personal accounts only, not work accounts. Not usable for Rory's Workspace account. |

What Google's own product cannot do, whatever the edition: clap to wake, the Jarvis voice and manner, the black glass look, a screen with no text, morning music, Rory's site app. So it cannot replace the build. It is still worth 20 minutes as a baseline (section 10, step 0), because it shows what Gemini does with Rory's real mailbox before any code is written.

### 8.4 Lessons other builders report
From the 2 Dec research audit and from builder write-ups read on 5 Dec:
1. Latency kills it. One Windows builder puts the limit at about 1.5 seconds before it stops feeling like a conversation.
2. Never let it send on its own. The good ones draft and ask.
3. Keep spoken answers short.
4. Speech engines mangle names, money, phone numbers and addresses. Test with real Urbanac names.
5. A sensitive speakerphone hears everything, including Jarvis himself. Wake sensitivity must be tuned on the real hardware in the real room.
6. Unsigned Windows installers are a known wall. Other projects are stuck on it too.

---

## 9. Verified technical facts

### 9.1 "Into Google Workspace": two readings (decision D1)
- Reading A: Jarvis is a Windows app whose brain is Gemini and whose data, accounts and cloud project all belong to Urbanac's Google Workspace. Nothing sits outside Google except the small app on Rory's PC.
- Reading B: Jarvis runs inside Google's own products (the Gemini app, Gmail, a Workspace add-on) with no separate app.
Reading B cannot meet R4, R6, R7, R8, R12 or R15, because Google's apps do not allow a custom voice persona, clap wake, a text-free screen or a custom look (see 8.3). This file therefore plans for Reading A. The owner must confirm.

### 9.2 Gemini Live API (the voice brain)
Checked 5 Dec 2026 on ai.google.dev unless stated.
- Current model: `gemini-3.8-live`, status stable, "the default Live API model for low-latency voice agents". Also `gemini-3.8-live-extended-thinking`. Older `gemini-3.1-flash-live-preview` is "Preview, legacy". VERIFIED (models page).
- It hears and speaks in one connection (audio in, audio out), with built-in turn detection and interruption. VERIFIED.
- Audio in: raw 16-bit PCM, 16 kHz, MIME type `audio/pcm;rate=16000`. Audio out: 24 kHz. VERIFIED.
- Voice is set with `speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName`. Voices can be previewed in AI Studio. Used so far: "Sadaltager" (the one the owner heard) and "Charon". VERIFIED for the setting; the best British-sounding voice is the owner's choice by ear.
- Language: native audio models switch language automatically and do not accept a language code. Restrict to English through the system instruction. VERIFIED.
- Names: input transcription accepts `customVocabulary` (best with up to 100 terms). Use it for site, supplier and client names. VERIFIED that the setting exists; its effect on what the model understands, as opposed to the transcript, is UNVERIFIED.
- Turn detection is tunable under `realtimeInputConfig.automaticActivityDetection` (silence 500 to 800 ms recommended). When interrupted the server sends `interrupted: true` and the app must stop playback. VERIFIED.
- Tools: function calling is supported. In 3.8 the default is non-blocking; `BLOCKING` is available. VERIFIED.
- 3.8 differences from 3.1: do not send `thinkingLevel`; proactive audio is always on; audio is the only reply type. VERIFIED.
- Sessions: a connection lasts about 10 minutes; the server sends a GoAway notice about 60 seconds before. Session resumption handles are valid for 2 hours. Context is 128k tokens; audio-only sessions reach the limit at about 15 minutes unless `contextWindowCompression` is on. Design for silent reconnects. VERIFIED (Google AI and Firebase docs).
- Ephemeral tokens: short-lived tokens for connecting from a client app, Live API only, v1beta. Google warns that long-lived API keys in client apps can be extracted. For one PC with an encrypted key held in the main process this is acceptable; do not put the raw key in the window. VERIFIED.

### 9.3 Cost of the Gemini API
- Free tier exists, needs only an "active project", no billing account. Moving to paid needs a linked billing account. VERIFIED 5 Dec (rate-limits page).
- Google's pricing page lists free input and output for `gemini-3.1-flash-live-preview` and `gemini-2.5-flash-native-audio-preview-12-2025`. I could not find `gemini-3.8-live` on the pricing page on 4 or 5 Dec. Evidence that 3.8 works free: Build B connected to it with a free-tier key on 2 Dec (LOG). Treat "3.8 Live is free" as LIKELY, and confirm at https://aistudio.google.com/rate-limit before relying on it.
- Free-tier limits for Live sessions are not published on the rate-limits page; they are shown per project in AI Studio. One user needs one session. UNVERIFIED numbers.
- Privacy trade-off: on the free tier Google's page says content is "used to improve our products". On the paid tier it is not. Rory's email is client data. The owner chose free on 2 Dec. This is decision D2, restated so nobody is surprised later.
- A Workspace licence does not include Gemini API usage. LOG (2 Dec brief).

### 9.4 Reaching Rory's Google data
Three ways. All free of charge according to the pages read; none needs a card.

1. Direct Google APIs with a one-time sign-in (what Builds B and C coded).
   - OAuth client of type "Desktop app", app set to "Internal" in Urbanac's own Google Cloud project, loopback sign-in with PKCE, refresh token stored encrypted on the PC. Internal apps need no Google verification, even for Gmail and Drive (LOG, 2 Dec research, Google OAuth docs).
   - Sign in once, silent renewal after that. Build B showed this surviving a restart once (LOG 3 Dec).
   - Internal apps only accept accounts inside urbanac.co.za. Testing on any other account needs a different client.
2. Google's official Workspace MCP servers. VERIFIED 5 Dec (developers.google.com/workspace/guides/configure-mcp-servers):
   - Generally available for Gmail, Drive, Docs, Sheets, Slides, Calendar, Chat, Tasks and People.
   - Addresses: `https://gmailmcp.googleapis.com/mcp/v1`, `https://calendarmcp.googleapis.com/mcp/v1`, `https://drivemcp.googleapis.com/mcp/v1`, `https://people.googleapis.com/mcp/v1`.
   - Scopes include gmail.readonly and gmail.compose, calendar.events.readonly, drive.readonly, contacts.readonly.
   - Antigravity setup: file `~/.gemini/config/mcp_config.json`, an `mcpServers` object, each entry with `serverUrl` and `oauth` (`clientId`, `clientSecret`). OAuth client type "Web application" with redirect `https://antigravity.google/oauth-callback`, and "Use this client for an AI-powered agent" ticked.
   - Best use: give Antigravity itself access to a test mailbox while building. For the finished app on Rory's PC, option 1 has fewer moving parts.
3. Service account with domain-wide delegation. Works, and Dennis as super admin can grant it, but it puts a key that can read every mailbox in the company on Rory's PC. Not recommended.

Missing from Google's connectors: nothing needed here. Contacts are covered by the People API.

### 9.5 Windows packaging
- Smart App Control is on on the test laptop and blocks unsigned installers. VERIFIED 2 Dec (Code Integrity event 3077).
- The stock Electron program is signed by its publisher and is allowed to run an app folder. VERIFIED 2 Dec and 4 Dec.
- So the zero-cost route is: signed stock Electron + Jarvis app folder + a shortcut named Jarvis with the Jarvis icon + start with Windows. Whether Windows then shows "Electron" instead of "Jarvis" in the tray or task manager is UNVERIFIED. If it does, R12 is only partly met and the alternatives are a paid code-signing certificate (needs owner approval under R19) or another signed shell. This is decision D3.
- Remote updates (R13) on the zero-cost route: the app checks GitHub for a newer app folder and swaps it on the next start. Only data files change, so Smart App Control is not involved. UNVERIFIED until one update has actually arrived on a second PC.

### 9.6 Antigravity (the builder)
- Rules files it reads: `AGENTS.md` or `GEMINI.md` in the project folder (always on), and `.agents/rules/*.md`. Global: `~/.gemini/AGENTS.md`. VERIFIED 5 Dec (antigravity.google/docs/rules).
- Limit: 24,000 bytes per rules file; larger files are cut off. Always-on rules share a 20,000-token budget. VERIFIED. This file is larger than that, so it must NOT be the rules file. The repo therefore has a short `AGENTS.md` that carries rule zero and the instruction list and tells the agent to read this file in full.
- Skills live in `.agents/skills/<name>/SKILL.md`; workflows in `.agents/workflows/`. VERIFIED.
- Google's examples repo offers a "Gemini Live API Dev skill" for coding agents. Install it before building. VERIFIED that it is offered; install steps are on that repo's page.
- Price: several pricing trackers dated 1 to 3 Dec 2026 say the free plan is $0 with a weekly agent quota, and paid plans start at $19.99 a month. I did not read Google's own pricing page. UNVERIFIED. If the free weekly quota runs out mid-build, the build pauses; it does not charge.

---

## 10. Build plan for Antigravity

### Recommended design (Reading A)
One small Windows app, three parts, one controller.

1. Shell (main process): tray icon, start with Windows, global hotkey for Dennis's admin, encrypted settings, log file, update check. Holds the Gemini key and the Google refresh token. Nothing secret goes to the window.
2. Voice loop: one `gemini-3.8-live` session. Microphone audio in, Jarvis audio out, tool calls for Google data. One state machine: standby, waking, listening, thinking, speaking. Silent reconnect with session resumption.
3. Face (window): black glass panels that swivel, driven by state and sound level. No text. No buttons.

Tools Jarvis can call: read calendar, search and read email, create an email draft (never send), look up a contact, search Drive, play, stop and change music, go to sleep. Later: Rory's site app.

Alternative if the direct WebSocket proves fragile: Google's ADK Live toolkit (item 15) running as a local Python service behind the same shell. It adds Python to Rory's PC, so use it only if needed.

Reuse from branch `v2`: `electron/google.js` (sign-in and read-only Google calls), `app/mic-worklet.js` (clap detector and 16 kHz capture), the tray and encrypted settings in `electron/main.js`. Fix the eight defects in section 5 first. Reuse from branch `archive-v1-failed`: the admin layout and the Gmail draft tool. Everything else is new.

### Step 0. Baseline and preconditions (no code)
0.1 Confirm the test mailbox. It must be an urbanac.co.za account with Gmail and Calendar switched on and real content. dennis@urbanac.co.za had neither on 3 Dec. Decision D4.
0.2 Check in AI Studio (signed in to the Urbanac account) that a free-tier key exists and that `gemini-3.8-live` shows limits on the rate-limit page. Do not click "Set up billing".
0.3 Baseline: install Google's Gemini app from gemini.google/desktop on the laptop, sign in with the test account, and ask for today's calendar and unread email. Note what it gets right, how long it takes, and whether voice is offered. 20 minutes. This is the bar the build must beat.
0.4 Restate the 30 instructions to the owner and get "yes".

### Milestones
One at a time. Each has a pass test the owner does by ear. One release per passed milestone.

| # | Milestone | Covers | Pass test on Dennis's laptop |
|---|---|---|---|
| 1 | Opens and speaks | R6, R10, R12 (part), R17, R19 | Double-click the Jarvis icon. Hear "Good morning, Rory" in the chosen voice within 3 seconds. No window asks for anything. Owner picks the voice from three samples. |
| 2 | Conversation in English | R2, R3, R5 | Ask "what day is it tomorrow?" Answer starts within 2 seconds. Ask a follow-up without touching anything. Talk over him: he stops. Say a sentence in Afrikaans: he answers in English or says he did not catch it. Ten exchanges, no foreign language. |
| 3 | Clap to wake | R7 | Clap twice, hear a chime, speak, get an answer. Ten times in a row on the real microphone. Talk normally for two minutes without clapping: he stays asleep. After 30 seconds of silence he goes back to standby. |
| 4 | Real Google | R16, R10 | Sign in once in admin. Ask "what's on today?", "any email from a client?", "what's Pieter's number?", "find the quote for the Smith job". Hear real answers from the real mailbox. Restart the PC: no sign-in, same answers. Disconnect the internet: he says so in one sentence. |
| 5 | The briefing | R1 | First wake of the day: briefing starts within 3 seconds, covers real calendar and email in order of importance, handles "tell me more about the second one" and "draft a reply saying Thursday". The draft appears in Gmail drafts and is not sent. |
| 6 | The face | R4, R11, R15 | Glass panels that swivel, black, glossy, no neon. During a full briefing there is no readable word, text box or button on screen. Pull the settings file out: Rory's screen still shows nothing to read. |
| 7 | Admin | R14, R11 | Admin opens only with Dennis's hotkey. It holds key, voice, name, clap sensitivity with a live meter, Google connection, music folder, log, version and update. Owner confirms it is "full". |
| 8 | Morning music | R8 | First wake of the day plays music, which fades under his voice. "Jarvis, change my morning music to..." changes it. Claps still work while music plays. |
| 9 | Install and update | R12, R13 | Fresh install on a second PC with Smart App Control on. Dennis publishes a new version from his desk; by the next start the second PC runs it with nobody touching it. |
| 10 | Rory's PC | R22, all | Five mornings in a row on Rory's PC with his microphone: clap, briefing, no sign-in, no text, no terminal. Names of his sites and suppliers understood. |
| Later | Rory's site app | R9 | When Dennis supplies it. |

Not to be built: face or fingerprint sign-in (R21).

---

## 11. Decisions only the owner can make

Each has a default so work is not blocked. The builder states the default it is using and carries on.

| # | Decision | Default |
|---|---|---|
| D1 | "Into Google Workspace": Reading A or B (9.1) | A |
| D2 | Free tier, where Google may use the content to improve its products, or paid tier (9.3) | Free, as chosen on 2 Dec |
| D3 | If Windows shows "Electron" instead of "Jarvis": accept it, or approve a code-signing certificate (9.5) | Accept, no cost |
| D4 | Which urbanac.co.za mailbox to test with (step 0.1) | None. This one has no safe default and blocks milestone 4. |
| D5 | Replace `main` on GitHub with the new build once milestone 1 passes | Keep old code on `archive-v1-failed` |

---

## 12. Where everything is

| Thing | Place |
|---|---|
| This file | Repo: `docs/HANDOVER.md` on branch `v2`. Drive: Claude Folder > Projects > Jarvis. |
| Short rules file for Antigravity | Repo root: `AGENTS.md` on branch `v2` |
| Build C code | Branch `v2` |
| Build B code (Gemini, reached milestone 4) | Branches `main` and `archive-v1-failed` |
| Build A code | Branch `archive-v0.5.0` |
| 2 Dec research audit, 2 Dec rebuild brief, screenshots | Drive: https://drive.google.com/drive/folders/1_Y7LZ5e1EX_vzMnrlFlGRRRPznPzkLLa |
| Build C on the laptop | `%LOCALAPPDATA%\Jarvis` (app), `%APPDATA%\Jarvis` (settings and log). Safe to delete. |

### To start in Antigravity
1. Open Antigravity and open the folder of a fresh clone of the repo, branch `v2`.
2. Check that `AGENTS.md` is at the top of the folder. Antigravity reads it by itself.
3. First message to the agent:

```
Read AGENTS.md and then docs/HANDOVER.md in full. Do not write any code yet. Restate all 30 instructions (R1 to R30) to me in your own words, list the five decisions (D1 to D5) with the default you will use, and tell me what you will check in Step 0. Then wait for my yes.
```

---

## 13. Sources

Google, read 5 Dec 2026 unless stated:
- Models: https://ai.google.dev/gemini-api/docs/models
- Gemini 3.8 Live: https://ai.google.dev/gemini-api/docs/models/gemini-3.8-live
- Live API guide: https://ai.google.dev/gemini-api/docs/live-guide
- Live sessions: https://ai.google.dev/gemini-api/docs/live-session
- Live API limits: https://firebase.google.com/docs/ai-logic/live-api/limits-and-specs
- Ephemeral tokens: https://ai.google.dev/gemini-api/docs/ephemeral-tokens
- Pricing (read 4 and 5 Dec): https://ai.google.dev/gemini-api/docs/pricing
- Rate limits and tiers: https://ai.google.dev/gemini-api/docs/rate-limits
- Workspace MCP servers: https://developers.google.com/workspace/guides/configure-mcp-servers
- Workspace CLI: https://developers.google.com/workspace/guides/workspace-cli
- ADK live agents: https://adk.dev/live/
- Antigravity rules: https://antigravity.google/docs/rules
- Antigravity skills: https://www.antigravity.google/docs/skills
- Gemini app for Windows: https://workspaceupdates.googleblog.com/2026/09/the-gemini-desktop-app-is-now-available-for-Windows.html
- Gemini connected apps for work accounts: https://support.google.com/gemini/answer/14959807
- Scheduled actions: https://support.google.com/gemini/answer/16316416
- Daily Brief limits: https://support.google.com/gemini/answer/17077455

Projects: each GitHub page named in section 8, read 5 Dec 2026. Stars, last commit and licence from shields.io, 5 Dec 2026 10:01.

Builder write-ups: https://dev.to/platonkuchdev/i-built-my-own-jarvis-for-windows-the-hardest-part-wasnt-the-ai-11lf ; https://www.tireddadtech.com/vault/jarvis-self-hosted-assistant

Antigravity pricing (third party, not Google's own page): https://costgoat.com/pricing/antigravity ; https://www.nxcode.io/resources/news/antigravity-pricing

Project records: commit history of logiagenesis/jarvis; laptop logs of 2, 3 and 4 Dec; chat records of 2 to 5 Dec; Drive folder above.

Not checked, stated so nobody assumes otherwise: whether the Gemini Windows app offers voice on a Workspace account; Urbanac's Workspace edition; free-tier session limits for 3.8 Live; whether the "...HMRg" key and the 2 Dec OAuth client still exist; Smart App Control on Rory's PC; Rory's graphics card; how well Gemini Live understands Rory's voice and site names.
