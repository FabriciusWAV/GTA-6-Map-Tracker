// VI Map Tracker – PlayStation trophy sync for the hosted version.
// Same logic as scripts/psn.mjs (the local server), running as a Supabase Edge Function.
//
// POST { action: 'status' | 'sync' | 'connect' | 'disconnect', npsso? }  with the signed-in user's token.
//   status      -> the last trophy list; syncs first when it is older than ~5 minutes
//   sync        -> sync now
//   connect     -> NPSSO -> Sony access + refresh tokens (the NPSSO itself is not stored), then sync
//   disconnect  -> forget the tokens and the list
// Tokens live in public.vi_map_psn (RLS on, no policies: only this function can read them),
// encrypted (AES-GCM, key derived from the service role key) so a database dump alone is useless.
// Unofficial PSN API (the PlayStation app's own), read-only, your own trophies. May break any time.

const SB = Deno.env.get('SUPABASE_URL')!;
const SRK = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;

const AUTH = 'https://ca.account.sony.com/api/authz/v3/oauth';
const API = 'https://m.np.playstation.com/api/trophy/v1';
const CLIENT_ID = '09515159-7237-4370-9b40-3806e67c0891';
const BASIC = 'Basic ' + btoa(CLIENT_ID + ':ucPjka5tntB2KqsP');
const REDIRECT = 'com.scee.psxandroid.scecompcall://redirect';
const SCOPE = 'psn:mobile.v2.core psn:clientapp';
const GAME = /grand\s*theft\s*auto\s*(vi|6)\b|\bgta\s*(vi|6)\b/i;
const FRESH_MS = 4.5 * 60000;

const MANUAL_MS = 60000;                 // "Sync now" at most once a minute
const ORIGINS = ['https://fabriciuswav.github.io', 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5190'];
let CORS: Record<string, string> = {};
function setCors(req: Request) {
  const o = req.headers.get('Origin') || '';
  CORS = { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0], 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
           'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin' };
}
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

/* ---------- tokens encrypted at rest ---------- */
let aesKey: CryptoKey | null = null;
async function key() {
  if (!aesKey) {
    const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('vi-map-psn|' + SRK));
    aesKey = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  return aesKey;
}
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function seal(t: Tokens | null) {
  if (!t) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(), new TextEncoder().encode(JSON.stringify(t))));
  return { v: 1, iv: b64(iv), c: b64(c) };
}
async function open(x: any): Promise<Tokens | null> {
  if (!x) return null;
  if (!x.v) return x as Tokens;                                   // stored before encryption: re-saved sealed on the next sync
  try {
    const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(x.iv) }, await key(), unb64(x.c));
    return JSON.parse(new TextDecoder().decode(p));
  } catch { return null; }                                         // key changed: connect again
}

type Tokens = { access: string; accessExp: number; refresh: string; refreshExp: number };
type State = { configured: boolean; ok: boolean; error: string; syncing: boolean; syncedAt: number; title: unknown; trophies: unknown[] };
const blank = (): State => ({ configured: false, ok: false, error: '', syncing: false, syncedAt: 0, title: null, trophies: [] });

/* ---------- table (service role) ---------- */
const db = (path: string, init: RequestInit = {}) =>
  fetch(SB + '/rest/v1/vi_map_psn' + path, { ...init, headers: { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json', ...(init.headers || {}) } });
async function load(uid: string): Promise<{ tokens: Tokens | null; state: State }> {
  const r = await db('?select=tokens,state&user_id=eq.' + uid);
  const rows = r.ok ? await r.json() : [];
  return { tokens: await open(rows[0]?.tokens), state: rows[0]?.state || blank() };
}
async function save(uid: string, tokens: Tokens | null, state: State) {
  await db('?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: uid, tokens: await seal(tokens), state: { ...state, syncing: false }, updated_at: new Date().toISOString() }) });
}

/* ---------- Sony ---------- */
async function tokenRequest(form: Record<string, string>): Promise<Tokens> {
  const r = await fetch(AUTH + '/token', { method: 'POST', headers: { Authorization: BASIC, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form).toString() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error('PSN login failed (' + r.status + (j.error_description ? ': ' + j.error_description : '') + ')');
  const now = Date.now();
  return { access: j.access_token, accessExp: now + (j.expires_in - 60) * 1000,
           refresh: j.refresh_token, refreshExp: now + ((j.refresh_token_expires_in || 5184000) - 3600) * 1000 };
}
async function fromNpsso(npsso: string) {
  const q = new URLSearchParams({ access_type: 'offline', client_id: CLIENT_ID, redirect_uri: REDIRECT, response_type: 'code', scope: SCOPE });
  const r = await fetch(AUTH + '/authorize?' + q, { headers: { Cookie: 'npsso=' + npsso }, redirect: 'manual' });
  const loc = r.headers.get('location') || '';
  const code = (loc.match(/[?&]code=([^&]+)/) || [])[1];
  if (!code) throw new Error('The NPSSO token was not accepted – get a fresh one and connect again');
  return tokenRequest({ code: decodeURIComponent(code), redirect_uri: REDIRECT, grant_type: 'authorization_code', token_format: 'jwt' });
}
async function access(t: Tokens): Promise<Tokens> {
  if (t.accessExp > Date.now()) return t;
  if (t.refreshExp > Date.now()) return tokenRequest({ refresh_token: t.refresh, grant_type: 'refresh_token', token_format: 'jwt', scope: SCOPE });
  throw new Error('PSN login expired – connect again with a fresh NPSSO token');
}
async function get(url: string, token: string) {
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token, 'Accept-Language': 'en-US' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('PSN request failed (' + r.status + (j.error?.message ? ': ' + j.error.message : '') + ')');
  return j;
}

async function sync(uid: string, tokens: Tokens, old: State): Promise<State> {
  const st: State = { ...blank(), title: old.title, trophies: old.trophies, configured: true };
  let tk: Tokens | null = tokens;
  try {
    tk = await access(tokens);
    let title: any = null, offset = 0;
    while (!title) {
      const page = await get(API + '/users/me/trophyTitles?limit=200&offset=' + offset, tk.access);
      const list = page.trophyTitles || [];
      title = list.find((t: any) => GAME.test(t.trophyTitleName || ''));
      offset += list.length;
      if (!list.length || offset >= (page.totalItemCount || 0)) break;
    }
    if (!title) {
      st.ok = true; st.title = null; st.trophies = [];
      st.error = 'GTA VI is not in your PSN trophy list yet – start the game once on PS5';
    } else {
      const svc = title.npServiceName || 'trophy2', id = encodeURIComponent(title.npCommunicationId);
      const [defs, mine] = await Promise.all([
        get(API + '/npCommunicationIds/' + id + '/trophyGroups/all/trophies?npServiceName=' + svc, tk.access),
        get(API + '/users/me/npCommunicationIds/' + id + '/trophyGroups/all/trophies?npServiceName=' + svc, tk.access),
      ]);
      const earned = new Map((mine.trophies || []).map((t: any) => [t.trophyId, t]));
      st.title = { id: title.npCommunicationId, name: title.trophyTitleName, platform: title.trophyTitlePlatform, icon: title.trophyTitleIconUrl || '',
                   progress: title.progress, earned: title.earnedTrophies, defined: title.definedTrophies };
      st.trophies = (defs.trophies || []).map((d: any) => {
        const m: any = earned.get(d.trophyId) || {};
        return { id: d.trophyId, name: d.trophyName || '', detail: d.trophyDetail || '', type: d.trophyType, hidden: !!d.trophyHidden,
                 earned: !!m.earned, earnedAt: m.earnedDateTime ? Date.parse(m.earnedDateTime) : 0,
                 progress: m.progress != null ? +m.progress : null, target: d.trophyProgressTargetValue != null ? +d.trophyProgressTargetValue : null,
                 icon: d.trophyIconUrl || '', rate: m.trophyEarnedRate != null ? +m.trophyEarnedRate : null };
      });
      st.ok = true; st.error = '';
    }
  } catch (e) {
    st.ok = false; st.error = String((e as Error)?.message || e);
    if (/NPSSO|login failed|expired/.test(st.error)) { tk = null; st.configured = false; }
  }
  st.syncedAt = Date.now();
  await save(uid, tk, st);
  return st;
}

Deno.serve(async (req) => {
  setCors(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  /* who is asking: the tracker's signed-in account */
  const u = await fetch(SB + '/auth/v1/user', { headers: { Authorization: req.headers.get('Authorization') || '', apikey: ANON } });
  if (!u.ok) return json({ error: 'Sign in first' }, 401);
  const uid = (await u.json()).id as string;

  const body = await req.json().catch(() => ({}));
  const { tokens, state } = await load(uid);
  try {
    switch (body.action) {
      case 'connect': {
        const npsso = String(body.npsso || '').trim().replace(/^.*"npsso"\s*:\s*"([^"]+)".*$/s, '$1');
        if (!/^[A-Za-z0-9]{64}$/.test(npsso)) return json({ ...blank(), configured: !!tokens, error: 'That is not an NPSSO token – it should be 64 letters and digits' });
        const t = await fromNpsso(npsso);
        return json(await sync(uid, t, blank()));
      }
      case 'disconnect':
        await db('?user_id=eq.' + uid, { method: 'DELETE' });
        return json(blank());
      case 'sync':
        if (tokens && Date.now() - (state.syncedAt || 0) < MANUAL_MS) return json({ ...state, configured: true });
        return json(tokens ? await sync(uid, tokens, state) : { ...state, configured: false });
      default: // status
        if (tokens && Date.now() - (state.syncedAt || 0) > FRESH_MS) return json(await sync(uid, tokens, state));
        return json({ ...state, configured: !!tokens });
    }
  } catch (e) {
    return json({ ...state, configured: !!tokens, ok: false, error: String((e as Error)?.message || e) });
  }
});
