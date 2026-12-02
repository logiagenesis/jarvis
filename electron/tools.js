// Jarvis's tools that need the internet, all free:
// - search_web: real Google Search through Gemini 2.5 Flash (its free tier includes search grounding)
// - get_weather: Open-Meteo, free public weather service, no account or key
const SEARCH_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];

const DECLARATIONS = [
  {
    name: 'search_web',
    description: 'Search Google for current information: news, facts, prices, opening hours, sports, anything that may have changed recently. Returns a short factual summary.',
    parameters: { type: 'OBJECT', properties: { query: { type: 'STRING', description: 'What to search for, as a clear question.' } }, required: ['query'] },
  },
  {
    name: 'get_weather',
    description: 'Current weather and the forecast for the next few days for a town or city. Default is Pretoria, South Africa.',
    parameters: { type: 'OBJECT', properties: { place: { type: 'STRING', description: 'Town or city, e.g. "Pretoria" or "Centurion".' } } },
  },
];

async function searchWeb(apiKey, query) {
  let last = '';
  for (const m of SEARCH_MODELS) {
    const out = await searchWith(m, apiKey, query);
    if (!out.startsWith('Search failed')) return out;
    last += out + ' | ';
  }
  return last;
}

async function searchWith(model, apiKey, query) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `${query}\n\nAnswer in at most 5 short factual sentences. The user is in Pretoria, South Africa. Today is ${new Date().toDateString()}.` }] }],
      tools: [{ google_search: {} }],
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = j?.error?.message || `HTTP ${r.status}`;
    return `Search failed (${model}, ${r.status}): ` + msg.slice(0, 160);
  }
  const grounded = !!j.candidates?.[0]?.groundingMetadata?.webSearchQueries?.length;
  if (!grounded) return `Search failed (${model}): answered without searching Google`;
  return (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(' ').trim() || 'No result found.';
}

const WMO = { 0: 'clear', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'fog', 51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain', 71: 'light snow', 73: 'snow', 75: 'heavy snow', 80: 'rain showers', 81: 'rain showers', 82: 'heavy rain showers', 95: 'thunderstorms', 96: 'thunderstorms with hail', 99: 'thunderstorms with hail' };

async function getWeather(place = 'Pretoria') {
  const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1&language=en`)).json();
  const loc = g.results?.[0];
  if (!loc) return `I could not find a place called ${place}.`;
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=4&timezone=Africa%2FJohannesburg`;
  const w = await (await fetch(u)).json();
  const days = (w.daily?.time || []).map((d, i) => `${d}: ${WMO[w.daily.weather_code[i]] || 'mixed'}, ${Math.round(w.daily.temperature_2m_min[i])} to ${Math.round(w.daily.temperature_2m_max[i])} degrees C, ${w.daily.precipitation_probability_max[i]}% chance of rain`);
  return `${loc.name}, ${loc.admin1 || ''}. Now: ${Math.round(w.current.temperature_2m)} degrees C, ${WMO[w.current.weather_code] || 'mixed'}, wind ${Math.round(w.current.wind_speed_10m)} km/h. Forecast: ${days.join('; ')}.`;
}

async function run(name, args, { apiKey, log }) {
  const t0 = Date.now();
  let out;
  try {
    if (name === 'search_web') out = await searchWeb(apiKey, String(args.query || ''));
    else if (name === 'get_weather') out = await getWeather(args.place || 'Pretoria');
    else out = 'Unknown tool.';
  } catch (e) { out = `${name} failed: ${e.message}`; }
  log(`[tool] ${name} ${JSON.stringify(args).slice(0, 120)} -> ${Date.now() - t0} ms: ${String(out).slice(0, 200)}`);
  return out;
}

module.exports = { DECLARATIONS, run, searchWeb, getWeather };
