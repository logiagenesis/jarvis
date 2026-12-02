# Jarvis desktop app: one-time setup

Done once by Dennis. After this, Rory's day is: switch on the PC, Jarvis opens and talks.

## 1. Accounts and keys (Dennis)

| What | Why | Where |
|---|---|---|
| Claude API key | Jarvis's brain | https://platform.claude.com > API keys. On Max/Ultra, first link the monthly API credit: claude.ai > Settings > Billing > API credits > Link organization (https://support.claude.com/en/articles/17154008) |
| AssemblyAI API key | HD speech recognition | https://www.assemblyai.com > dashboard > API keys |
| ElevenLabs API key + voice ID | HD voice | https://elevenlabs.io > API keys; pick a voice in the Voice Library and copy its voice ID |
| Google OAuth client (Desktop app) | Gmail, Calendar, Contacts, Drive with no daily sign-in | Step 2 below |

Jarvis still works without AssemblyAI/ElevenLabs (standard voice). It needs the Claude key to think.

## 2. Google Workspace connection (Dennis, as Urbanac Google admin)

Because the app is "Internal" to urbanac.co.za, Google does not require app verification (https://developers.google.com/identity/protocols/oauth2/production-readiness/overview).

1. Sign in to https://console.cloud.google.com with the Urbanac admin account and create a project called "Jarvis".
2. Turn on these four APIs (open each link, make sure the Jarvis project is selected, click Enable):
   - https://console.cloud.google.com/apis/library/gmail.googleapis.com
   - https://console.cloud.google.com/apis/library/calendar-json.googleapis.com
   - https://console.cloud.google.com/apis/library/people.googleapis.com
   - https://console.cloud.google.com/apis/library/drive.googleapis.com
3. Set up the consent screen as Internal and create a client of type "Desktop app". Copy the client ID and client secret.
   Google moves these screens around. Send me a screenshot when you get there and I'll give the exact clicks.

## 3. Install on Rory's PC

1. Download the installer: https://github.com/logiagenesis/jarvis/releases (latest release > Jarvis Setup .exe).
2. Run it. Windows may say "Windows protected your PC" because the app isn't code-signed yet: click More info > Run anyway.
3. Jarvis opens. Click the gear icon (top right) and fill in: name, Claude key, AssemblyAI key, ElevenLabs key + voice ID, Google client ID + secret, active sites. SAVE.
4. Click "Connect Google (once)". The browser opens; sign in as Rory, allow. The tab says "Jarvis is connected to Google."
5. When Windows asks to allow the microphone, allow it.

From then on:
- Clap twice to wake Jarvis (on by default; Admin > Voice & Wake to change sensitivity or turn off). The sound is analysed on the PC only.
- Morning music: Admin > Morning > Choose music folder (any folder of mp3/m4a/wav files), pick the track. Or by voice: "Jarvis, change my morning music to …".
- Jarvis starts when Windows starts (setting: Start Jarvis when Windows starts).
- Closing the window sends Jarvis to the tray (bottom right). Right-click the tray icon for Talk / Brief me / Quit.
- Control+Alt+J talks to Jarvis from any program (changeable in Settings).
- First open each day: Jarvis runs the morning briefing by himself.

## 4. Remote updates (nobody touches Rory's PC)

1. A change is pushed to GitHub with a higher version number in package.json (for example 0.2.0 → 0.2.1).
2. GitHub builds the new installer and publishes it as a Release by itself.
3. Rory's Jarvis checks GitHub when it starts and every 4 hours, downloads the update in the background, shows "Jarvis update ready", and installs it the next time Jarvis restarts. The tray menu also gets "Restart to install update".

Every push to main also builds a test installer under https://github.com/logiagenesis/jarvis/actions (Artifacts > Jarvis-Setup) for testing before release.

## Hardware
Rory's PC (Dell Precision 5820, Xeon W-2135, 32 GB RAM, Windows 11 Pro) is more than enough: speech, voice and brain run in the cloud. A USB speakerphone with echo cancellation is recommended so Jarvis doesn't hear himself.

## Not tested yet
- HD speech (AssemblyAI) and HD voice (ElevenLabs): coded to the vendors' docs, not yet run with real keys.
- Key encryption uses Windows' own protection (DPAPI via Electron); only tested on Linux here, where none exists.
- The Windows build and auto-update: first real test is the first GitHub Actions run.
