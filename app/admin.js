const J = window.jarvis;
const $ = (id) => document.getElementById(id);
const flash = (msg, ok = true) => { const s = $('status'); s.textContent = msg; s.className = ok ? 'ok' : 'bad'; setTimeout(() => (s.textContent = ''), 4000); };

async function load() {
  const c = await J.getConfig();
  $('geminiKey').value = c.geminiKey || '';
  $('voice').value = c.voice || 'Charon';
  $('name').value = c.name || 'Rory';
  $('autoStart').checked = !!c.autoStart;
  $('cid').value = c.googleClientId || '';
  $('csec').placeholder = c.hasClientSecret ? 'saved (leave blank to keep)' : 'paste secret';
  $('gstat').textContent = c.googleConnected ? `connected as ${c.googleEmail}` : 'not connected';
  $('gstat').className = c.googleConnected ? 'ok' : 'bad';
}

$('save').onclick = async () => {
  await J.setConfig({ geminiKey: $('geminiKey').value, voice: $('voice').value, name: $('name').value || 'Rory', autoStart: $('autoStart').checked });
  flash('Saved');
};
$('saveG').onclick = async () => {
  const patch = { googleClientId: $('cid').value };
  if ($('csec').value.trim()) patch.googleClientSecret = $('csec').value;
  await J.setConfig(patch); $('csec').value = ''; await load();
};
$('connect').onclick = async () => {
  $('gstat').textContent = 'waiting for sign-in in your browser…'; $('gstat').className = '';
  const r = await J.connectGoogle();
  if (!r.ok) { $('gstat').textContent = 'failed: ' + r.error; $('gstat').className = 'bad'; } else load();
};
$('disconnect').onclick = async () => { await J.disconnectGoogle(); load(); };
load();
