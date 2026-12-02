// Short glassy two-note chime: "I'm listening."
let ctx = null;
export function chime() {
  ctx = ctx || new AudioContext();
  const t = ctx.currentTime;
  [[880, 0], [1320, 0.09]].forEach(([f, d]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.18, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.35);
    o.connect(g); g.connect(ctx.destination); o.start(t + d); o.stop(t + d + 0.4);
  });
}
