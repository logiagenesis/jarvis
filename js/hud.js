// Visuals for the black-glass theme: drifting dark background with a mirror floor,
// and an original liquid-glass orb that reacts to voice. state: idle | listening | thinking | speaking
export const hud = { state: 'idle', level: 0 };

// Subtle tints only (no neon): silver idle, ice listening, pearl thinking, bright white speaking
const TINT = { idle: [200, 208, 218], listening: [176, 220, 255], thinking: [222, 214, 236], speaking: [255, 255, 255] };

export function startBackground(canvas) {
  const ctx = canvas.getContext('2d');
  let w, h, blobs;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    blobs = Array.from({ length: 5 }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h * .6, r: 250 + Math.random() * 300, a: Math.random() * 6, s: .0006 + i * .0002 }));
  }
  resize(); addEventListener('resize', resize);
  let t = 0;
  (function frame() {
    t++;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    // soft drifting light, several shades of black/graphite
    for (const b of blobs) {
      const x = b.x + Math.cos(t * b.s + b.a) * 120, y = b.y + Math.sin(t * b.s * 1.3 + b.a) * 80;
      const g = ctx.createRadialGradient(x, y, 0, x, y, b.r);
      g.addColorStop(0, 'rgba(70,78,90,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    // glossy black floor: horizon gradient + faint reflected streaks
    const fy = h * .68;
    const fg = ctx.createLinearGradient(0, fy, 0, h);
    fg.addColorStop(0, 'rgba(30,32,36,0.55)'); fg.addColorStop(.04, 'rgba(10,11,13,0.9)'); fg.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = fg; ctx.fillRect(0, fy, w, h - fy);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, fy, w, 1);
    for (let i = 0; i < 6; i++) {
      const x = ((i * 271 + t * .15) % (w + 200)) - 100;
      const sg = ctx.createLinearGradient(x, fy, x, h);
      sg.addColorStop(0, 'rgba(255,255,255,0.035)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(x, fy, 2 + (i % 3), h - fy);
    }
    // vignette
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.75)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    requestAnimationFrame(frame);
  })();
}

export function startReactor(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = 360, H = 470;
  canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cx = W / 2, cy = 175, R = 118;
  let t = 0, lvl = 0, tint = [...TINT.idle];

  function drawOrb(c) {
    const col = (a) => `rgba(${tint[0] | 0},${tint[1] | 0},${tint[2] | 0},${a})`;
    // outer halo
    const halo = c.createRadialGradient(cx, cy, R * .9, cx, cy, R * 1.6 + lvl * 30);
    halo.addColorStop(0, col(.10 + lvl * .15)); halo.addColorStop(1, col(0));
    c.fillStyle = halo; c.beginPath(); c.arc(cx, cy, R * 1.7 + lvl * 30, 0, Math.PI * 2); c.fill();

    // waveform ring
    c.save(); c.translate(cx, cy);
    c.beginPath();
    const pts = 180;
    for (let i = 0; i <= pts; i++) {
      const a = i / pts * Math.PI * 2;
      const n = Math.sin(a * 6 + t * .05) * .5 + Math.sin(a * 11 - t * .08) * .3 + Math.sin(a * 3 + t * .02) * .2;
      const r = R + 16 + n * (2 + lvl * 22);
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    c.strokeStyle = col(.35 + lvl * .4); c.lineWidth = 1.2; c.stroke();
    c.restore();

    // glass sphere body: near-black with depth
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
    const body = c.createRadialGradient(cx - R * .3, cy - R * .4, R * .1, cx, cy, R);
    body.addColorStop(0, '#2a2d33'); body.addColorStop(.55, '#0b0c0f'); body.addColorStop(1, '#000');
    c.fillStyle = body; c.fillRect(cx - R, cy - R, R * 2, R * 2);

    // liquid bands inside the glass
    c.globalCompositeOperation = 'screen';
    for (let k = 0; k < 5; k++) {
      c.beginPath();
      const amp = 10 + lvl * 34 + k * 3, ph = t * (.018 + k * .006) + k * 1.3;
      for (let x = -R; x <= R; x += 4) {
        const y = Math.sin(x * .028 + ph) * amp + Math.sin(x * .061 - ph * 1.4) * amp * .4 + (k - 2) * 14;
        c[x === -R ? 'moveTo' : 'lineTo'](cx + x, cy + y);
      }
      const lg = c.createLinearGradient(cx - R, 0, cx + R, 0);
      lg.addColorStop(0, col(0)); lg.addColorStop(.5, col(.22 + lvl * .35 - k * .03)); lg.addColorStop(1, col(0));
      c.strokeStyle = lg; c.lineWidth = 2 + (k === 2 ? 1.5 : 0); c.stroke();
    }
    // inner core glow
    const core = c.createRadialGradient(cx, cy, 0, cx, cy, R * (.45 + lvl * .35));
    core.addColorStop(0, col(.30 + lvl * .5)); core.addColorStop(1, col(0));
    c.fillStyle = core; c.fillRect(cx - R, cy - R, R * 2, R * 2);
    c.globalCompositeOperation = 'source-over';

    // specular highlights (moving slightly, like a lit glass ball)
    const hx = cx - R * .38 + Math.sin(t * .006) * 6, hy = cy - R * .48;
    const spec = c.createRadialGradient(hx, hy, 0, hx, hy, R * .55);
    spec.addColorStop(0, 'rgba(255,255,255,0.55)'); spec.addColorStop(.25, 'rgba(255,255,255,0.12)'); spec.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = spec; c.fillRect(cx - R, cy - R, R * 2, R * 2);
    const bot = c.createRadialGradient(cx + R * .2, cy + R * .95, 0, cx + R * .2, cy + R * .95, R * .7);
    bot.addColorStop(0, 'rgba(255,255,255,0.10)'); bot.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = bot; c.fillRect(cx - R, cy - R, R * 2, R * 2);
    c.restore();

    // rim
    const rim = c.createLinearGradient(cx, cy - R, cx, cy + R);
    rim.addColorStop(0, 'rgba(255,255,255,0.55)'); rim.addColorStop(.5, 'rgba(255,255,255,0.06)'); rim.addColorStop(1, 'rgba(255,255,255,0.25)');
    c.strokeStyle = rim; c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
  }

  (function frame() {
    t++;
    let target = hud.level;
    if (hud.state === 'speaking') target = Math.max(target, .3 + .4 * Math.abs(Math.sin(t * .21)) * (.6 + .4 * Math.random()));
    if (hud.state === 'thinking') target = .22 + .12 * Math.sin(t * .08);
    if (hud.state === 'idle') target = .05 + .03 * Math.sin(t * .025);
    lvl += (target - lvl) * .15;
    const goal = TINT[hud.state] || TINT.idle;
    for (let i = 0; i < 3; i++) tint[i] += (goal[i] - tint[i]) * .05;

    ctx.clearRect(0, 0, W, H);
    drawOrb(ctx);
    // mirror reflection on the glossy floor
    ctx.save();
    ctx.translate(0, (cy + R) * 2 + 8); ctx.scale(1, -1);
    ctx.globalAlpha = .28;
    drawOrb(ctx);
    ctx.restore();
    // fade the reflection into black
    ctx.globalCompositeOperation = 'destination-out';
    const mask = ctx.createLinearGradient(0, cy + R + 4, 0, H);
    mask.addColorStop(0, 'rgba(0,0,0,0.2)'); mask.addColorStop(.6, 'rgba(0,0,0,1)');
    ctx.fillStyle = mask; ctx.fillRect(0, cy + R + 4, W, H);
    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(frame);
  })();
}

// Glass panels tilt toward the mouse and carry a moving specular highlight.
export function enableTilt(selector, maxDeg = 5) {
  document.querySelectorAll(selector).forEach(el => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
      if (document.body.classList.contains('preboot')) return;
      el.style.transform = `rotateX(${(.5 - py) * maxDeg}deg) rotateY(${(px - .5) * maxDeg}deg) translateZ(6px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  });
}
