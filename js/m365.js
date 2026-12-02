// Microsoft 365 sign-in (auth code + PKCE, no library) and Graph reads for mail + calendar.
// Requires an Entra app registration with a "Single-page application" redirect URI.
// Microsoft limits SPA refresh tokens to 24 hours, so Rory signs in once a day.
import { load, save, remove, todayKey } from './store.js';

const SCOPES = 'openid profile offline_access User.Read Mail.Read Calendars.Read';
const GRAPH = 'https://graph.microsoft.com/v1.0';

export function redirectUri() { return location.origin + location.pathname; }

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function randomString(n = 64) { const a = new Uint8Array(n); crypto.getRandomValues(a); return b64url(a); }

export async function signIn(clientId, tenant, silent = false) {
  if (!clientId) throw new Error('Add the Application (client) ID in Settings first.');
  const verifier = randomString(64);
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const state = randomString(16);
  sessionStorage.setItem('jarvis.pkce', JSON.stringify({ verifier, state, clientId, tenant }));
  const p = new URLSearchParams({
    client_id: clientId, response_type: 'code', redirect_uri: redirectUri(), response_mode: 'query',
    scope: SCOPES, code_challenge: challenge, code_challenge_method: 'S256', state,
    ...(silent ? { prompt: 'none' } : {}),
  });
  location.href = `https://login.microsoftonline.com/${encodeURIComponent(tenant || 'organizations')}/oauth2/v2.0/authorize?${p}`;
}

async function tokenRequest(tenant, body) {
  const r = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(tenant || 'organizations')}/oauth2/v2.0/token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error_description || j.error || 'Microsoft sign-in failed');
  save('ms.tokens', { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in - 120) * 1000, clientId: body.client_id, tenant });
  return j.access_token;
}

// Call on page load. Returns true if it just finished a sign-in redirect.
export async function handleRedirect() {
  const q = new URLSearchParams(location.search);
  if (!q.has('code') && !q.has('error')) return false;
  const saved = JSON.parse(sessionStorage.getItem('jarvis.pkce') || 'null');
  history.replaceState({}, '', redirectUri());
  if (q.has('error')) {
    // Silent sign-in failed (no live Microsoft session in this browser): needs one manual sign-in.
    if (/login_required|interaction_required|consent_required/.test(q.get('error'))) { sessionStorage.setItem('jarvis.silentFailed', '1'); return false; }
    throw new Error(q.get('error_description') || q.get('error'));
  }
  if (!saved || saved.state !== q.get('state')) throw new Error('Sign-in state mismatch, please try again.');
  sessionStorage.removeItem('jarvis.pkce');
  await tokenRequest(saved.tenant, {
    client_id: saved.clientId, scope: SCOPES, code: q.get('code'), redirect_uri: redirectUri(),
    grant_type: 'authorization_code', code_verifier: saved.verifier,
  });
  return true;
}

export async function getToken() {
  const t = load('ms.tokens', null);
  if (!t) return null;
  if (t.access && Date.now() < t.exp) return t.access;
  if (!t.refresh) return null;
  try {
    return await tokenRequest(t.tenant, { client_id: t.clientId, scope: SCOPES, refresh_token: t.refresh, grant_type: 'refresh_token' });
  } catch { remove('ms.tokens'); return null; }
}
export function signOut() { remove('ms.tokens'); }
export function isConnected() { return !!load('ms.tokens', null); }

async function graph(path, token, extraHeaders = {}) {
  const r = await fetch(GRAPH + path, { headers: { Authorization: 'Bearer ' + token, ...extraHeaders } });
  if (!r.ok) throw new Error(`Graph ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

export async function fetchCalendar(token) {
  const d = todayKey(); // SAST date, SAST is fixed UTC+02:00
  const start = `${d}T00:00:00+02:00`, end = `${d}T23:59:59+02:00`;
  const q = `/me/calendarView?startDateTime=${encodeURIComponent(start)}&endDateTime=${encodeURIComponent(end)}` +
    `&$orderby=start/dateTime&$top=50&$select=subject,start,end,location,organizer,isAllDay`;
  const j = await graph(q, token, { Prefer: 'outlook.timezone="South Africa Standard Time"' });
  return j.value.map(e => ({
    time: e.isAllDay ? 'All day' : e.start.dateTime.slice(11, 16),
    end: e.isAllDay ? '' : e.end.dateTime.slice(11, 16),
    title: e.subject || '(no subject)',
    where: e.location?.displayName || '',
    who: e.organizer?.emailAddress?.name || '',
  }));
}

export async function fetchMail(token, hours = 36) {
  const since = new Date(Date.now() - hours * 3600e3).toISOString();
  const q = `/me/mailFolders/inbox/messages?$filter=${encodeURIComponent(`receivedDateTime ge ${since}`)}` +
    `&$orderby=receivedDateTime desc&$top=40&$select=id,subject,from,receivedDateTime,bodyPreview,importance,isRead,webLink`;
  const j = await graph(q, token);
  return j.value.map(m => ({
    id: m.id,
    from: m.from?.emailAddress?.name || m.from?.emailAddress?.address || 'unknown',
    fromAddr: m.from?.emailAddress?.address || '',
    subject: m.subject || '(no subject)',
    received: m.receivedDateTime,
    preview: (m.bodyPreview || '').slice(0, 300),
    important: m.importance === 'high',
    unread: !m.isRead,
    link: m.webLink,
  }));
}

// Called on every open. If Microsoft is set up but the 24-hour token has lapsed, quietly bounce
// through Microsoft sign-in. With "Stay signed in" ticked once, this needs no typing or clicking.
export async function ensureSignedIn(clientId, tenant) {
  if (!clientId) return false;
  if (await getToken()) return true;
  if (sessionStorage.getItem('jarvis.silentFailed')) return false; // don't loop
  await signIn(clientId, tenant, true);
  return false; // page is navigating away
}
