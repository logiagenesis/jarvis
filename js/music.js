// Morning music: plays a track from the chosen music folder when Jarvis wakes, then fades out.
let player = null, fadeTimer = null;

function fadeTo(target, ms, done) {
  clearInterval(fadeTimer);
  if (!player) return done && done();
  const start = player.volume, steps = Math.max(1, Math.round(ms / 50)); let i = 0;
  fadeTimer = setInterval(() => {
    i++; if (player) player.volume = Math.max(0, Math.min(1, start + (target - start) * (i / steps)));
    if (i >= steps) { clearInterval(fadeTimer); done && done(); }
  }, 50);
}

export async function playTrack(name, { volume = 0.6, seconds = 20 } = {}) {
  stopMusic(true);
  const url = await window.jarvis?.music?.url(name);
  if (!url) return false;
  player = new Audio(url); player.volume = 0;
  try { await player.play(); } catch { player = null; return false; }
  fadeTo(volume, 1500);
  if (seconds > 0) setTimeout(() => fadeOutMusic(), seconds * 1000);
  player.onended = () => { player = null; };
  return true;
}
// Lower the music while Jarvis talks, bring it back after.
export function duck(on, volume = 0.6) { if (player) fadeTo(on ? volume * 0.15 : volume, 400); }
export function fadeOutMusic(ms = 2500) { if (!player) return; fadeTo(0, ms, () => stopMusic(true)); }
export function stopMusic(now = false) {
  clearInterval(fadeTimer);
  if (player) { player.pause(); player.src = ''; player = null; }
}
export const musicPlaying = () => !!player;

// Best match for a spoken request like "the Hans Zimmer one" against the file names.
export function matchTrack(files, query) {
  const words = String(query || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1);
  let best = null, bestScore = 0;
  for (const f of files) {
    const name = f.toLowerCase();
    const score = words.reduce((s, w) => s + (name.includes(w) ? w.length : 0), 0);
    if (score > bestScore) { best = f; bestScore = score; }
  }
  return best;
}
