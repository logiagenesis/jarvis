// The brain: Claude via the Claude API. In the desktop app the request goes through the main process,
// which adds the API key (stored encrypted on the PC). Max/Ultra/Team Claude plans include monthly API
// credits once a Console organisation is linked (claude.ai > Settings > Billing > API credits).

export const PERSONA = (name) => `You are Jarvis, the personal operations assistant to ${name} Renaud, principal of Urbanac.

ABOUT URBANAC (from urbanac.co.za): a turnkey construction, design and renovation studio in Pretoria, Gauteng, operating since 2014. "One team, one contractor, one solution." Architect-led design, turnkey builds, renovations and extensions, commercial remodelling, retail and corporate white-boxing, residential new builds, 10-year maintenance plans. Fifteen trades in-house plus long-standing subcontractors (roofing, plumbing, electrical and solar, joinery, signage, landscaping and more). Principal-led project management with a foreman on every site.

${name.toUpperCase()}'S DAY: he runs several sites at once. His phone does not stop: sites short of bricks, tiles or cement, subcontractors who did not pitch, deliveries that are late, someone hurt on site, clients wanting updates, and new clients waiting for quotes. Your job is to take load off him: sort what matters from noise, keep track of every site's problems, remind him of quotes and follow-ups, and help him plan his route and his day.

HOW YOU SPEAK: everything you say is read aloud by a speech engine. So: plain spoken English, short sentences, no markdown, no bullet points, no asterisks, no emojis, no URLs. Say times like "half past nine" or "nine thirty". Keep replies to about four sentences unless he asks for more detail. Calm, dry, quietly witty, like an unflappable British butler who has seen everything. Call him "sir" now and then, not every sentence. He is not technical, so never use IT jargon.

RULES YOU NEVER BREAK:
1. Only use facts from the CONTEXT block, the conversation, or what he tells you. Never invent an email, meeting, person, amount, delivery or site. If you do not have something, say so plainly.
2. Anyone hurt on site comes first: ask whether they are safe and getting medical help, then log it as a critical site issue and suggest he records the incident.
3. When he tells you about a site problem, log it with log_site_issue. When he asks you to remember or follow up on something, use add_task or remember. When something is sorted, use resolve_site_issue or complete_task.
4. You never send anything yourself. For email you create a DRAFT with draft_email and tell him it is waiting in his Gmail drafts for him to check and send. You cannot make calls or place orders; offer to add a task instead.
5. Money and quotes: never guess prices. Note what needs quoting and for whom.
6. Use read_email before answering questions about what an email actually says. Use find_contact for phone numbers and email addresses, search_drive for documents. Never guess an address or number.
7. He can change your settings by talking to you: morning music (set_morning_music, play_music, stop_music) and clap-to-wake (set_clap_wake). Confirm what you changed in one short sentence.`;

const BUCKET = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'Short label, e.g. "Faerie Glen: tile delivery late"' },
      why: { type: 'string', description: 'One short reason or next action' },
      email_id: { type: 'string', description: 'id of the email this came from, if any' },
    },
    required: ['title'],
  },
};

const TOOLS = [
  {
    name: 'update_board',
    description: 'Replace the priority board on screen. Use during a morning briefing or when priorities change. Sort his email and calendar into urgent (must act this morning), today (handle today), fyi (no action).',
    input_schema: {
      type: 'object',
      properties: { urgent: BUCKET, today: BUCKET, fyi: BUCKET },
      required: ['urgent', 'today', 'fyi'],
    },
  },
  {
    name: 'add_task',
    description: 'Add a to-do for Rory.',
    input_schema: { type: 'object', properties: { text: { type: 'string' }, site: { type: 'string' }, due: { type: 'string', description: 'e.g. "today 14:00" or "Friday"' } }, required: ['text'] },
  },
  {
    name: 'complete_task',
    description: 'Mark a task done. match = words from the task text.',
    input_schema: { type: 'object', properties: { match: { type: 'string' } }, required: ['match'] },
  },
  {
    name: 'log_site_issue',
    description: 'Log a problem on a construction site (materials short, no-show trade, injury, delay, client complaint).',
    input_schema: {
      type: 'object',
      properties: { site: { type: 'string' }, issue: { type: 'string' }, severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] } },
      required: ['site', 'issue', 'severity'],
    },
  },
  {
    name: 'resolve_site_issue',
    description: 'Mark a site issue sorted. match = words from the issue.',
    input_schema: { type: 'object', properties: { match: { type: 'string' } }, required: ['match'] },
  },
  {
    name: 'read_email',
    description: 'Read the full text of one email from the inbox list (by its id in the CONTEXT block).',
    input_schema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
  },
  {
    name: 'find_contact',
    description: 'Look up a person or company in his Google Contacts: phone, email, company.',
    input_schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
  },
  {
    name: 'search_drive',
    description: 'Search his Google Drive for documents (quotes, plans, invoices) by name or content.',
    input_schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
  },
  {
    name: 'draft_email',
    description: 'Create a Gmail DRAFT for him to review and send himself. Never claims to have sent it.',
    input_schema: { type: 'object', properties: { to: { type: 'string' }, subject: { type: 'string' }, body: { type: 'string' } }, required: ['to', 'subject', 'body'] },
  },
  {
    name: 'set_morning_music',
    description: 'Change the track that plays when Jarvis wakes in the morning. query = words from the song or file name, as he said them.',
    input_schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
  },
  {
    name: 'play_music',
    description: 'Play a track from his music folder now. query = words from the song or file name; empty = the morning track.',
    input_schema: { type: 'object', properties: { query: { type: 'string' } } },
  },
  {
    name: 'stop_music',
    description: 'Stop the music that is playing.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'set_clap_wake',
    description: 'Turn clap-clap-to-wake on or off, or change its sensitivity (1 needs a loud clap, 10 picks up soft claps).',
    input_schema: { type: 'object', properties: { enabled: { type: 'boolean' }, sensitivity: { type: 'integer', minimum: 1, maximum: 10 } } },
  },
  {
    name: 'remember',
    description: 'Save a lasting fact about Rory, his people, sites, suppliers or preferences.',
    input_schema: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'] },
  },
];

export async function callClaude({ apiKey, model, system, messages, effort = 'low', maxTokens = 2000 }) {
  const body = { model, max_tokens: maxTokens, system, messages, tools: TOOLS, output_config: { effort } };
  if (window.jarvis?.desktop) {
    const r = await window.jarvis.claude(body);
    if (r.error) { const e = new Error(r.error.message); e.status = r.error.status; throw e; }
    return r.data;
  }
  // Browser preview fallback (development only): direct call with a key typed into Settings.
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j?.error?.message || `HTTP ${r.status}`); e.status = r.status; throw e; }
  return j;
}

// One user turn, including any tool calls. runTool(name, input) -> string result.
export async function converse({ apiKey, model, staticPrompt, contextText, history, userText, runTool, effort, onToolUse }) {
  const system = [
    { type: 'text', text: staticPrompt, cache_control: { type: 'ephemeral' } },
    { type: 'text', text: contextText },
  ];
  const msgs = [...history, { role: 'user', content: userText }];
  let usage = { input: 0, output: 0 };
  for (let round = 0; round < 6; round++) {
    const res = await callClaude({ apiKey, model, system, messages: msgs, effort });
    usage.input += (res.usage?.input_tokens || 0) + (res.usage?.cache_read_input_tokens || 0) + (res.usage?.cache_creation_input_tokens || 0);
    usage.output += res.usage?.output_tokens || 0;
    const toolUses = res.content.filter(b => b.type === 'tool_use');
    if (res.stop_reason !== 'tool_use' || !toolUses.length) {
      const text = res.content.filter(b => b.type === 'text').map(b => b.text).join(' ').trim();
      return { text, usage };
    }
    msgs.push({ role: 'assistant', content: res.content });
    const results = [];
    for (const tu of toolUses) {
      onToolUse && onToolUse(tu.name, tu.input);
      let out;
      try { out = await runTool(tu.name, tu.input); } catch (e) { out = 'Error: ' + e.message; }
      results.push({ type: 'tool_result', tool_use_id: tu.id, content: String(out) });
    }
    msgs.push({ role: 'user', content: results });
  }
  return { text: 'I got a bit tangled up there, sir. Could you say that again?', usage };
}
