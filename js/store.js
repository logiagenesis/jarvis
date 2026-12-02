// Local storage helpers + settings. Everything stays in this browser.
const P = 'jarvis.';

export function load(key, fallback) {
  try { const v = localStorage.getItem(P + key); return v == null ? fallback : JSON.parse(v); }
  catch { return fallback; }
}
export function save(key, val) {
  try { localStorage.setItem(P + key, JSON.stringify(val)); } catch { /* storage full or blocked */ }
}
export function remove(key) { try { localStorage.removeItem(P + key); } catch {} }

export const DEFAULTS = {
  apiKey: '',
  model: 'claude-sonnet-5-5',
  name: 'Rory',
  voice: '',
  lang: 'en-ZA',
  rate: 1.0,
  msClientId: '',
  msTenant: 'urbanac.co.za',
};

export function settings() { return { ...DEFAULTS, ...load('settings', {}) }; }
export function saveSettings(s) { save('settings', s); }

// South Africa has no daylight saving: always UTC+02:00.
export function todayKey() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(new Date());
}
export function nowSAST() {
  return new Intl.DateTimeFormat('en-ZA', {
    timeZone: 'Africa/Johannesburg', weekday: 'long', day: 'numeric', month: 'long',
    year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(new Date());
}
export function uid() { return Math.random().toString(36).slice(2, 9); }
