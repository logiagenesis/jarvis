// Google Workspace for the desktop app: one-time sign-in (OAuth for desktop apps: loopback + PKCE),
// then a refresh token renews access silently. Gmail, Calendar, Contacts, Drive.
const http = require('http');
const crypto = require('crypto');

const SCOPES = [
  'openid', 'email',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.compose',      // create drafts (Jarvis never sends on its own)
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/contacts.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
].join(' ');

const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function signIn(clientId, clientSecret, openBrowser) {
  return new Promise((resolve, reject) => {
    const verifier = b64url(crypto.randomBytes(48));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
    const state = b64url(crypto.randomBytes(16));
    const server = http.createServer(async (req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (!u.searchParams.has('code') && !u.searchParams.has('error')) { res.writeHead(404); return res.end(); }
      const done = (ok, msg) => {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
        res.end(`<html><body style="background:#000;color:#eee;font-family:Segoe UI,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh"><div style="text-align:center"><h2>${ok ? 'Jarvis is connected to Google.' : 'Google sign-in failed.'}</h2><p>${esc(msg)}</p><p>You can close this tab.</p></div></body></html>`);
        server.close();
      };
      try {
        if (u.searchParams.get('error')) throw new Error(u.searchParams.get('error'));
        if (u.searchParams.get('state') !== state) throw new Error('state mismatch');
        const r = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: clientId, client_secret: clientSecret, code: u.searchParams.get('code'),
            code_verifier: verifier, redirect_uri: redirectUri, grant_type: 'authorization_code',
          }),
        });
        const j = await r.json();
        if (!r.ok || !j.refresh_token) throw new Error(j.error_description || j.error || 'no refresh token returned');
        let email = '';
        try { email = JSON.parse(Buffer.from(j.id_token.split('.')[1], 'base64').toString()).email || ''; } catch {}
        done(true, email);
        resolve({ refreshToken: j.refresh_token, email });
      } catch (e) { done(false, e.message); reject(e); }
    });
    let redirectUri = '';
    server.listen(0, '127.0.0.1', () => {
      redirectUri = `http://127.0.0.1:${server.address().port}`;
      const p = new URLSearchParams({
        client_id: clientId, redirect_uri: redirectUri, response_type: 'code', scope: SCOPES,
        access_type: 'offline', prompt: 'consent', code_challenge: challenge, code_challenge_method: 'S256', state,
      });
      openBrowser(`https://accounts.google.com/o/oauth2/v2/auth?${p}`);
    });
    setTimeout(() => { server.close(); reject(new Error('Sign-in timed out (5 minutes).')); }, 5 * 60e3);
  });
}

// ---------- access tokens ----------
let cache = { token: '', exp: 0, for: '' };
async function accessToken(c) {
  if (cache.token && cache.for === c.googleRefreshToken && Date.now() < cache.exp) return cache.token;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: c.googleClientId, client_secret: c.googleClientSecret, refresh_token: c.googleRefreshToken, grant_type: 'refresh_token' }),
  });
  const j = await r.json();
  if (!r.ok) { const e = new Error(j.error_description || j.error || 'refresh failed'); e.code = j.error; throw e; }
  cache = { token: j.access_token, exp: Date.now() + (j.expires_in - 120) * 1000, for: c.googleRefreshToken };
  return cache.token;
}
async function g(c, url, opts = {}) {
  const t = await accessToken(c);
  const r = await fetch(url, { ...opts, headers: { Authorization: 'Bearer ' + t, ...(opts.headers || {}) } });
  if (!r.ok) throw new Error(`Google ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

// South Africa is fixed UTC+02:00 (no daylight saving).
const sastDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(new Date());
const header = (m, name) => (m.payload?.headers || []).find(h => h.name.toLowerCase() === name.toLowerCase())?.value || '';

function decodeBody(part) {
  if (!part) return '';
  if (part.mimeType === 'text/plain' && part.body?.data) return Buffer.from(part.body.data, 'base64url').toString('utf8');
  for (const p of part.parts || []) { const t = decodeBody(p); if (t) return t; }
  if (part.mimeType === 'text/html' && part.body?.data) return Buffer.from(part.body.data, 'base64url').toString('utf8').replace(/<[^>]+>/g, ' ');
  return '';
}

const METHODS = {
  async today(c, args = {}) { return METHODS.calendar(c, { date: sastDate() }); },
  async calendar(c, { date }) {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? date : sastDate();
    const q = new URLSearchParams({ timeMin: `${d}T00:00:00+02:00`, timeMax: `${d}T23:59:59+02:00`, singleEvents: 'true', orderBy: 'startTime', timeZone: 'Africa/Johannesburg', maxResults: '50' });
    const j = await g(c, `https://www.googleapis.com/calendar/v3/calendars/primary/events?${q}`);
    return (j.items || []).map(e => ({
      time: e.start?.dateTime ? e.start.dateTime.slice(11, 16) : 'All day',
      end: e.end?.dateTime ? e.end.dateTime.slice(11, 16) : '',
      title: e.summary || '(no title)', where: e.location || '', who: e.organizer?.displayName || e.organizer?.email || '',
      link: e.htmlLink || '',
    }));
  },
  async mail(c, { hours = 36, max = 30 }) {
    const days = Math.max(1, Math.ceil(hours / 24));
    const list = await g(c, `https://gmail.googleapis.com/gmail/v1/users/me/messages?${new URLSearchParams({ q: `in:inbox newer_than:${days}d`, maxResults: String(max) })}`);
    const ids = (list.messages || []).map(m => m.id);
    const meta = await Promise.all(ids.map(id => g(c, `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`)));
    return meta.map(m => {
      const from = header(m, 'From');
      return {
        id: m.id, threadId: m.threadId,
        from: from.replace(/<.*>/, '').replace(/"/g, '').trim() || from,
        fromAddr: (from.match(/<([^>]+)>/) || [])[1] || from,
        subject: header(m, 'Subject') || '(no subject)',
        received: new Date(Number(m.internalDate)).toISOString(),
        preview: (m.snippet || '').slice(0, 300),
        unread: (m.labelIds || []).includes('UNREAD'),
        important: (m.labelIds || []).includes('IMPORTANT'),
        link: `https://mail.google.com/mail/u/0/#all/${m.threadId}`,
      };
    });
  },
  async email(c, { id }) {
    const m = await g(c, `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`);
    return { from: header(m, 'From'), to: header(m, 'To'), subject: header(m, 'Subject'), date: header(m, 'Date'), body: decodeBody(m.payload).replace(/\s+\n/g, '\n').slice(0, 6000) };
  },
  async contacts(c, { query }) {
    const j = await g(c, `https://people.googleapis.com/v1/people/me/connections?${new URLSearchParams({ personFields: 'names,emailAddresses,phoneNumbers,organizations', pageSize: '1000' })}`);
    const q = String(query || '').toLowerCase();
    return (j.connections || []).map(p => ({
      name: p.names?.[0]?.displayName || '', emails: (p.emailAddresses || []).map(e => e.value), phones: (p.phoneNumbers || []).map(x => x.value),
      company: p.organizations?.[0]?.name || '',
    })).filter(p => !q || JSON.stringify(p).toLowerCase().includes(q)).slice(0, 10);
  },
  async drive(c, { query }) {
    const safe = String(query || '').replace(/['\\]/g, ' ');
    const j = await g(c, `https://www.googleapis.com/drive/v3/files?${new URLSearchParams({ q: `(name contains '${safe}' or fullText contains '${safe}') and trashed = false`, fields: 'files(id,name,mimeType,modifiedTime,webViewLink)', pageSize: '10', orderBy: 'modifiedTime desc' })}`);
    return (j.files || []).map(f => ({ name: f.name, type: f.mimeType, modified: f.modifiedTime, link: f.webViewLink }));
  },
  async draft(c, { to, subject, body }) {
    const mime = [`To: ${to}`, `Subject: ${subject}`, 'Content-Type: text/plain; charset="UTF-8"', '', body].join('\r\n');
    const j = await g(c, 'https://gmail.googleapis.com/gmail/v1/users/me/drafts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { raw: Buffer.from(mime).toString('base64url') } }),
    });
    return { draftId: j.id, link: 'https://mail.google.com/mail/u/0/#drafts' };
  },
};

async function call(c, method, args) {
  if (!METHODS[method]) throw new Error('Unknown Google method ' + method);
  return METHODS[method](c, args);
}

module.exports = { signIn, call, sastDate };
