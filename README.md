# Jarvis // Urbanac

Voice-first personal operations assistant for Rory Renaud (Urbanac, Pretoria). Built by Logi-Ink.

Open it in Microsoft Edge or Google Chrome, click ENGAGE, and talk. Jarvis greets you, reads your Outlook calendar and the last 36 hours of email, sorts everything into Urgent / Today / FYI, logs site problems, keeps your to-do list, and talks you through the day.

Live preview: https://logiagenesis.github.io/jarvis/

## What v1 does
- Black glass interface: frosted panels that tilt with the mouse, a liquid-glass orb that reacts to voice, mirror floor.
- Voice in (Edge/Chrome speech recognition, South African English) and voice out (prefers the Edge "Microsoft Ryan Online (Natural)" British voice).
- Hands-free mode: after Jarvis speaks, it listens again. Hold Space to talk.
- Morning briefing runs automatically on the first open of the day.
- Brain: Claude Sonnet 5.5 by default (Opus 5.5 / Haiku 5.5 selectable). Tools: update the priority board, add/complete tasks, log/resolve site issues, remember facts.
- Microsoft 365: reads mail + calendar via Microsoft Graph (read-only). Without it, Jarvis runs on clearly labelled demo data.
- Everything (key, tasks, issues, chat) is stored only in the browser on Rory's PC.

## What v1 does NOT do (yet)
- Send email, make calls, place orders, read WhatsApp or phone calls.
- Run in the background when the tab is closed.

## Files
- `index.html`, `css/jarvis.css` — interface
- `js/app.js` — wiring, briefing, context, tools
- `js/brain.js` — Claude API calls + Jarvis persona
- `js/m365.js` — Microsoft sign-in (PKCE) + Graph mail/calendar
- `js/voice.js` — speech in/out
- `js/hud.js` — orb, background, glass tilt
- `docs/SETUP.md` — setup steps (Dennis + Rory)
