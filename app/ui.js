// The face: a glossy black glass sphere. No text, ever.
// standby: dark, slow silver breathing | connecting/thinking: a thin silver arc circling
// listening: soft white rim that follows his voice | speaking: rim and inner glow follow Jarvis's voice
// error/off: a dim amber rim
import { boot, onState, getState, wake, outLevel } from './jarvis.js';
import * as J from './jarvis.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
document.getElementById('tap').addEventListener('click', () => wake('tap'));
document.getElementById('close').addEventListener('click', () => window.jarvis.hide());

function resize() { const d = devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', resize); resize();

let smooth = 0, spin = 0, t0 = performance.now();
function frame(now) {
  const t = (now - t0) / 1000; const s = getState();
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.30;
  let target = 0;
  if (s === 'speaking') target = outLevel();
  else if (s === 'listening') target = J.level;
  else if (s === 'standby') target = 0.06 + 0.04 * Math.sin(t * 1.3);
  smooth += (target - smooth) * 0.25;
  ctx.clearRect(0, 0, W, H);

  // soft shadow under the sphere
  const sh = ctx.createRadialGradient(cx, cy + R * 1.05, R * 0.1, cx, cy + R * 1.05, R * 1.1);
  sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(cx, cy + R * 1.08, R * 1.0, R * 0.22, 0, 0, Math.PI * 2); ctx.fill();

  // outer halo that breathes with the voice
  const rimCol = s === 'error' || s === 'off' ? '255,170,80' : '235,240,255';
  const haloA = (s === 'standby' ? 0.10 : 0.18) + smooth * 0.55;
  const halo = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * (1.35 + smooth * 0.35));
  halo.addColorStop(0, `rgba(${rimCol},${haloA})`); halo.addColorStop(1, `rgba(${rimCol},0)`);
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.8, 0, Math.PI * 2); ctx.fill();

  // the black glass body
  const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.05, cx, cy, R);
  body.addColorStop(0, '#3b3d44'); body.addColorStop(0.35, '#111216'); body.addColorStop(0.85, '#040405'); body.addColorStop(1, '#000');
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

  // inner glow when he speaks
  if (smooth > 0.02) {
    const g = ctx.createRadialGradient(cx, cy + R * 0.15, 0, cx, cy + R * 0.15, R * 0.8);
    g.addColorStop(0, `rgba(${rimCol},${Math.min(0.5, smooth * 0.6)})`); g.addColorStop(1, `rgba(${rimCol},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  }

  // glossy reflections (top window highlight + bottom bounce light)
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  const hl = ctx.createLinearGradient(0, cy - R, 0, cy - R * 0.1);
  hl.addColorStop(0, 'rgba(255,255,255,0.42)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl; ctx.beginPath(); ctx.ellipse(cx - R * 0.05, cy - R * 0.55, R * 0.62, R * 0.38, -0.12, 0, Math.PI * 2); ctx.fill();
  const bl = ctx.createRadialGradient(cx, cy + R * 1.1, R * 0.2, cx, cy + R * 1.1, R * 0.9);
  bl.addColorStop(0, 'rgba(160,170,190,0.22)'); bl.addColorStop(1, 'rgba(160,170,190,0)');
  ctx.fillStyle = bl; ctx.fillRect(cx - R, cy, R * 2, R);
  ctx.restore();

  // crisp rim
  ctx.lineWidth = 1.5 + smooth * 3;
  ctx.strokeStyle = `rgba(${rimCol},${0.25 + smooth * 0.7})`;
  ctx.beginPath(); ctx.arc(cx, cy, R + 1, 0, Math.PI * 2); ctx.stroke();

  // circling arc while connecting / thinking
  if (s === 'connecting' || s === 'thinking') {
    spin += 0.06;
    ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(235,240,255,0.85)';
    ctx.beginPath(); ctx.arc(cx, cy, R + 10, spin, spin + 1.1); ctx.stroke();
    ctx.strokeStyle = 'rgba(235,240,255,0.35)';
    ctx.beginPath(); ctx.arc(cx, cy, R + 10, spin + Math.PI, spin + Math.PI + 0.6); ctx.stroke();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
onState(() => {});
boot();
