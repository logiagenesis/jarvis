// Dev test: runs the real Jarvis brain (brain.js + claude-cli.js) outside the app, on the signed-in Claude plan.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const cli = require('../electron/claude-cli.js');
globalThis.window = { jarvis: { desktop: true, claude: (body) => cli.messages(body, 'claude-sonnet-5-5') } };
const { PERSONA, converse } = await import('../js/brain.js');
const ctx = `TODAY: 07:00 Site walk Faerie Glen; 09:30 Client meeting kitchen and patio quote, Waterkloof, J. Botha.
INBOX: 1) Supplier: tile order 4471 (600x600 porcelain) delayed, now Thursday. 2) J. Botha: when can I expect the quote? 3) FNB statement.`;
const t0 = Date.now();
const r = await converse({ model: 'claude-sonnet-5-5', staticPrompt: PERSONA('Rory'), contextText: ctx, history: [],
  userText: 'Morning briefing please. First call update_board to sort my inbox into urgent, today and fyi. Log site problems with log_site_issue and add a task for any quote I owe. Then talk me through it in about a minute.',
  runTool: async (name, input) => { console.log('TOOL', name, JSON.stringify(input).slice(0, 120)); return 'ok'; }, onToolUse: () => {} });
console.log('SECONDS', Math.round((Date.now() - t0) / 1000));
console.log('SPOKEN:', r.text);
