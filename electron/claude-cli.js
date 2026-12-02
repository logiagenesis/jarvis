// Jarvis brain via the Claude subscription signed in on this PC (Claude Code CLI, "claude -p").
// No API key and no Console credit needed: usage comes out of the signed-in plan's limits.
// Emulates one Messages API call (system + messages + tools in, text/tool_use blocks out),
// so the window's existing tool loop keeps working unchanged.
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

function cliPath() {
  const home = os.homedir();
  const candidates = [
    path.join(home, '.local', 'bin', 'claude.exe'),
    path.join(home, '.local', 'bin', 'claude'),
  ];
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    if (!dir) continue;
    candidates.push(path.join(dir, 'claude.exe'), path.join(dir, 'claude.cmd'), path.join(dir, 'claude'));
  }
  return candidates.find((p) => { try { return fs.statSync(p).isFile(); } catch { return false; } }) || null;
}

function textOf(content) {
  if (typeof content === 'string') return content;
  return (content || []).map((b) => {
    if (b.type === 'text') return b.text;
    if (b.type === 'tool_use') return `[called tool ${b.name} with ${JSON.stringify(b.input)}]`;
    if (b.type === 'tool_result') return `[tool result: ${typeof b.content === 'string' ? b.content : JSON.stringify(b.content)}]`;
    return '';
  }).join('\n');
}

function buildPrompt(body) {
  const system = Array.isArray(body.system) ? body.system.map((b) => b.text).join('\n\n') : (body.system || '');
  const tools = (body.tools || []).map((t) => `- ${t.name}: ${t.description}\n  input schema: ${JSON.stringify(t.input_schema)}`).join('\n');
  const convo = (body.messages || []).map((m) => `${m.role === 'user' ? 'USER' : 'JARVIS'}:\n${textOf(m.content)}`).join('\n\n');
  return `${system}

TOOLS YOU CAN CALL:
${tools}

HOW TO ANSWER: reply with ONE JSON object and nothing else, no code fences:
{"text": "what Jarvis says out loud (can be empty when calling tools)", "tool_calls": [{"name": "tool_name", "input": {...}}]}
Use "tool_calls": [] when no tool is needed. After tool results come back you will be asked again.

CONVERSATION SO FAR:
${convo}

Now give Jarvis's next reply as the JSON object.`;
}

function parseReply(raw) {
  let s = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) {
    try { const j = JSON.parse(s.slice(a, b + 1)); return { text: String(j.text || ''), calls: Array.isArray(j.tool_calls) ? j.tool_calls : [] }; } catch {}
  }
  if (/"tool_calls"|^\s*\{/.test(s)) return { text: 'I got a bit tangled up there, sir. Could you say that again?', calls: [] };
  return { text: s, calls: [] }; // plain text answer
}

const SCHEMA = JSON.stringify({
  type: 'object',
  properties: {
    text: { type: 'string' },
    tool_calls: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, input: { type: 'object' } }, required: ['name', 'input'] } },
  },
  required: ['text', 'tool_calls'],
});

function messages(body, model) {
  return new Promise((resolve) => {
    const exe = cliPath();
    if (!exe) return resolve({ error: { status: 0, message: 'Claude is not signed in on this PC (Claude Code not found)' } });
    const args = ['-p', '--output-format', 'json', '--json-schema', SCHEMA, '--tools', '', '--strict-mcp-config',
      '--system-prompt', 'You are the reasoning engine of Jarvis, a voice assistant. Follow the instructions in the user message exactly.'];
    if (model) args.push('--model', /sonnet/i.test(model) ? 'sonnet' : /haiku/i.test(model) ? 'haiku' : /opus/i.test(model) ? 'opus' : model);
    const t0 = Date.now(); console.log('[claude-cli] start', exe, 'msgs=', (body.messages||[]).length);
    const child = spawn(exe, args, { cwd: os.tmpdir(), windowsHide: true, env: { ...process.env, ANTHROPIC_API_KEY: '' } });
    let out = '', err = '';
    const timer = setTimeout(() => { child.kill(); resolve({ error: { status: 0, message: 'Claude took too long to answer' } }); }, 120000);
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', (e) => { clearTimeout(timer); resolve({ error: { status: 0, message: 'Could not start Claude: ' + e.message } }); });
    child.on('close', (code) => {
      clearTimeout(timer);
      console.log('[claude-cli] done code=', code, 'ms=', Date.now() - t0, 'out=', out.slice(0, 400), 'err=', err.slice(0, 400));
      let j;
      try { j = JSON.parse(out); } catch { return resolve({ error: { status: 0, message: 'Claude error: ' + (err || out).slice(0, 300) } }); }
      if (j.is_error) return resolve({ error: { status: j.api_error_status || 0, message: String(j.result || 'Claude error').slice(0, 300) } });
      const so = j.structured_output;
      const { text, calls } = (so && typeof so === 'object')
        ? { text: String(so.text || ''), calls: Array.isArray(so.tool_calls) ? so.tool_calls : [] }
        : parseReply(j.result);
      const content = [];
      if (text) content.push({ type: 'text', text });
      calls.forEach((c, i) => content.push({ type: 'tool_use', id: `toolu_cli_${Date.now()}_${i}`, name: c.name, input: c.input || {} }));
      resolve({ data: {
        content, stop_reason: calls.length ? 'tool_use' : 'end_turn',
        usage: { input_tokens: j.usage?.input_tokens || 0, output_tokens: j.usage?.output_tokens || 0,
          cache_read_input_tokens: j.usage?.cache_read_input_tokens || 0, cache_creation_input_tokens: j.usage?.cache_creation_input_tokens || 0 },
      } });
    });
    child.stdin.end(buildPrompt(body));
  });
}

module.exports = { cliPath, messages, buildPrompt, parseReply };
