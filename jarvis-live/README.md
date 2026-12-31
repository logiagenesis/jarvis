# Jarvis (voice base)

A Jarvis that talks back, built on [ASHR12/iris](https://github.com/ASHR12/iris) v0.4.0
by Ashutosh Shrivastava, MIT licence (see `LICENSE`, which must stay with the code).

## Try it on Windows

1. Install Node.js LTS from https://nodejs.org.
2. Get a free key at https://aistudio.google.com/apikey. Do not turn on billing or add a card.
3. Open PowerShell and paste:

```powershell
cd $HOME
Invoke-WebRequest https://github.com/logiagenesis/jarvis/archive/refs/heads/claude/project-thread-i9a1ss.zip -OutFile jarvis.zip
Expand-Archive jarvis.zip jarvis-test -Force
cd (Get-ChildItem jarvis-test -Directory)[0].FullName
cd jarvis-live
npm.cmd ci
npm.cmd start
```

   The first start also downloads Electron, so give it a few minutes.

4. Paste the key into the setup screen, choose a voice, allow the microphone.
5. **Alt+W** wakes him, **Alt+S** puts him to sleep. He goes to standby after 5 quiet minutes.

What to listen for, on speakers and not headphones: always English; still answering after
20 minutes; he stops when you talk over him; he does not answer himself.

## Changed from iris

- English rule placed first in the system instruction.
- Context compression added, so sessions can pass Google's 15 minute limit.
- Session resumption: already in iris, kept.
- Echo cancellation: already in iris (Chromium's), kept.
- Model `gemini-4-live`. Google's pages disagree on whether `gemini-live-1` is free, so it is not the default.
- Voice `Charon`, calm British persona.
- Hermes agent and Google Search off. Spoken words are never sent to the screen.
- Mic audio goes out in 30 ms blocks, as Google advises. Iris sent about 375 tiny messages a second.
- Camera no longer switches on when he wakes. Screen shows the orb and a one-word status.
- Left out: "Hey Iris" wake-word models, Python sidecar, demo vault, media.

Not here yet: clap to wake, Google data, briefing, glass skin, installer.
