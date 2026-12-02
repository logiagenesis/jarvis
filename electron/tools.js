// Jarvis's tools that need the internet, all free:
// - search_web: real Google Search through Gemini 2.5 Flash (its free tier includes search grounding)
// - get_weather: Open-Meteo, free public weather service, no account or key
// Gemini's own Google Search is not free on this account (Google answered 429 "exceeded your current quota"
// for every model, tested 2 Dec 2026). So search uses two free public sources instead:
// Google News (RSS, no key) for anything current, and Wikipedia for facts.
const UA = { 'user-agent': 'Jarvis/1.0 (Logi-Ink; voice assistant)' };
const decode = (t) => t.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]+>/g, '').trim();

async function googleNews(query) {
  const u = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-ZA&gl=ZA&ceid=ZA:en`;
  const xml = await (await fetch(u, { headers: UA })).text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6).map(m => {
    const title = decode((m[1].match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
    const date = decode((m[1].match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || '');
    return `- ${title} (${date.slice(0, 16)})`;
  });
  return items.length ? `Google News results:\n${items.join('\n')}` : '';
}

async function wikipedia(query) {
  const s = await (await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=1&format=json`, { headers: UA })).json();
  const title = s.query?.search?.[0]?.title;
  if (!title) return '';
  const p = await (await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { headers: UA })).json();
  return p.extract ? `Wikipedia (${title}): ${p.extract}` : '';
}

async function searchWeb(_apiKey, query) {
  const [news, wiki] = await Promise.all([googleNews(query).catch(() => ''), wikipedia(query).catch(() => '')]);
  const out = [news, wiki].filter(Boolean).join('\n\n');
  return out || 'Nothing found for that search.';
}

const DECLARATIONS = [
  {
    name: 'search_web',
    description: 'Search the internet: Google News headlines for anything current (news, events, sport, companies, people, load shedding, traffic incidents) plus a Wikipedia summary for general facts. Summarise the results in your own words.',
    parameters: { type: 'OBJECT', properties: { query: { type: 'STRING', description: 'What to search for, a few keywords.' } }, required: ['query'] },
  },
  {
    name: 'get_weather',
    description: 'Current weather and the forecast for the next few days for a town or city. Default is Pretoria, South Africa.',
    parameters: { type: 'OBJECT', properties: { place: { type: 'STRING', description: 'Town or city, e.g. "Pretoria" or "Centurion".' } } },
  },
];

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
  log(`[tool] ${name} ${JSON.stringify(args).slice(0, 120)} -> ${Date.now() - t0} ms: ${String(out).slice(0, 600).replace(/\n/g, ' / ')}`);
  return out;
}

module.exports = { DECLARATIONS, run, searchWeb, getWeather };
