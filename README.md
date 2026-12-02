# Jarvis // Urbanac

A Windows desktop app: Rory Renaud's voice operations assistant (Urbanac, Pretoria). Built by Logi-Ink.

It starts with Windows, sits in the system tray, greets Rory, reads his Google Workspace (Gmail, Calendar, Contacts, Drive), sorts what matters, logs site problems, keeps his to-do list, drafts emails for him to approve, and talks him through the day.

## How it works
- Desktop app built with Electron. GitHub builds the Windows installer automatically: Actions tab > "Build Jarvis for Windows" > Jarvis-Setup.
- Brain: Claude (Sonnet 5.5 default) through the Claude API, paid from the API credit included in Claude Max/Ultra plans.
- Voice in: AssemblyAI streaming speech recognition (HD). Falls back to standard recognition if not set up.
- Voice out: ElevenLabs (HD voice). Falls back to the Windows voice.
- Google: signs in once with a Google "Desktop app" OAuth client, then renews silently. No daily sign-in.
- Every key and token is stored encrypted on Rory's PC by Windows (Electron safeStorage / DPAPI). The Jarvis window never sees them.
- Jarvis never sends anything on its own: emails become Gmail drafts for Rory to check and send.

## Files
- `electron/main.js`: app shell, tray, hotkey, auto-start, encrypted settings, Claude/AssemblyAI/ElevenLabs calls
- `electron/google.js`: Google sign-in and Gmail/Calendar/Contacts/Drive
- `electron/preload.js`: the only bridge to the window (no secrets cross it)
- `index.html`, `css/`, `js/`: the black-glass interface, voice, brain, tools
- `docs/SETUP.md`: one-time setup
- `docs/RESEARCH-AUDIT.md`: research behind the design

## Run from source (developers)
```
npm install
npm start
```
