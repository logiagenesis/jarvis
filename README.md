# Jarvis 2.0 (Urbanac)

Voice-only assistant for Rory Renaud. Rebuilt from zero on 4 Dec 2026. The failed first build is kept on branch `archive-v1-failed`.

## What it does
- Windows tray app (Electron). Opens at Windows start-up, greets Rory out loud and offers his briefing.
- Talk: Google Gemini Live (`gemini-3.1-flash-live-preview`, free tier) hears and speaks in one step: no Windows voice, no typing.
- Wake: clap twice, click the sphere, click the tray icon, or press Ctrl+Space. Click or clap while he talks to stop him; talking over him also stops him.
- Sleep: says goodbye on "thanks Jarvis, that's all", or after 30 seconds of silence goes back to waiting for claps.
- Google (read-only): Calendar, Gmail, Contacts, Drive, signed in once in Admin. Silent token refresh after that.
- Screen: a black glass sphere only. No text.
- Admin (tray > Admin…): Gemini key, voice, name, auto-start, Google connection. Keys are encrypted with Windows (Electron safeStorage).

## Not built yet
Morning music, remote updates, Rory's site-management app, sending email.

## Run (dev)
```
npm install
npm start
```
Proof test of key, voice and tool calling: `GEMINI_KEY=... node test/live-check.mjs` (writes `test/greeting.wav`).

## Costs
Gemini free tier: no card. Google's pricing page says free-tier content may be used to improve Google's products.
