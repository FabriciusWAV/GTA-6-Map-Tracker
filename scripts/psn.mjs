/**
 * PlayStation trophy sync (unofficial PSN API – the one the PlayStation app uses).
 *
 * Setup: put your NPSSO token in a file called .env in the project root:
 *     PSN_NPSSO=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
 *   optional:
 *     PSN_TITLE_ID=NPWR12345_00     force a game (else the first title matching "Grand Theft Auto VI" / "GTA VI")
 *     PSN_POLL_MINUTES=5            how often to check (min 2)
 *
 * The NPSSO token is used once to get access + refresh tokens. The refresh token
 * (valid ~2 months) is kept in data/psn-tokens.json, so you only need a new NPSSO
 * when that runs out. Both files are private: never share or commit them.
 *
 * Only reads YOUR OWN trophy list. Endpoints follow the psn-api project
 * (https://github.com/achievements-app/psn-api). Unofficial = may break any time.
 */
import fs from 'node:fs';
import path from 'node:path';

const AUTH = 'https://ca.account.sony.com/api/authz/v3/oauth';
const API = 'https://m.np.playstation.com/api/trophy/v1';
const CLIENT_ID = '09515159-7237-4370-9b40-3806e67c0891';
const BASIC = 'Basic ' + Buffer.from(CLIENT_ID + ':ucPjka5tntB2KqsP').toString('base64');
const REDIRECT = 'com.scee.psxandroid.scecompcall://redirect';
const SCOPE = 'psn:mobile.v2.core psn:clientapp';
const GAME = /grand\s*theft\s*auto\s*(vi|6)\b|\bgta\s*(vi|6)\b/i;

export function createPsn(root) {
  const ENV = path.join(root, '.env');
  const TOK = path.join(root, 'data', 'psn-tokens.json');
  const CACHE = path.join(root, 'data', 'psn-trophies.json');
  let state = { configured: false, ok: false, error: '', syncing: false, syncedAt: 0, title: null, trophies: [] };
  try { Object.assign(state, JSON.parse(fs.readFileSync(CACHE, 'utf8')), { syncing: false }); } catch {}
  let timer = null, listeners = new Set(), trophyListeners = new Set();
  /* what the OBS trophy popup needs (no tokens, nothing private) */
  const alertOf = (t) => ({ id: t.id, name: t.name, detail: t.detail, type: t.type, icon: /^https:\/\//.test(t.icon || '') ? t.icon : '',
                            rate: t.rate, earnedAt: t.earnedAt, game: state.title ? state.title.name : '' });

  function env() {
    const o = {};
    try {
      fs.readFileSync(ENV, 'utf8').split(/\r?\n/).forEach((l) => {
        const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m) o[m[1]] = m[2].replace(/^["']|["']$/g, '');
      });
    } catch {}
    return { npsso: o.PSN_NPSSO || process.env.PSN_NPSSO || '', titleId: o.PSN_TITLE_ID || process.env.PSN_TITLE_ID || '',
             minutes: Math.max(2, +(o.PSN_POLL_MINUTES || process.env.PSN_POLL_MINUTES) || 5) };
  }
  const readTok = () => { try { return JSON.parse(fs.readFileSync(TOK, 'utf8')); } catch { return null; } };
  const saveTok = (t) => fs.writeFileSync(TOK, JSON.stringify(t));

  async function tokenRequest(form) {
    const r = await fetch(AUTH + '/token', { method: 'POST', headers: { Authorization: BASIC, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(form).toString() });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error('PSN login failed (' + r.status + (j.error_description ? ': ' + j.error_description : '') + ')');
    const now = Date.now();
    const t = { access: j.access_token, accessExp: now + (j.expires_in - 60) * 1000,
                refresh: j.refresh_token, refreshExp: now + ((j.refresh_token_expires_in || 5184000) - 3600) * 1000, npssoHash: '' };
    return t;
  }
  async function fromNpsso(npsso) {
    const q = new URLSearchParams({ access_type: 'offline', client_id: CLIENT_ID, redirect_uri: REDIRECT, response_type: 'code', scope: SCOPE });
    const r = await fetch(AUTH + '/authorize?' + q, { headers: { Cookie: 'npsso=' + npsso }, redirect: 'manual' });
    const loc = r.headers.get('location') || '';
    const code = (loc.match(/[?&]code=([^&]+)/) || [])[1];
    if (!code) throw new Error('The NPSSO token was not accepted – get a fresh one (see README › PlayStation trophy sync)');
    return tokenRequest({ code: decodeURIComponent(code), redirect_uri: REDIRECT, grant_type: 'authorization_code', token_format: 'jwt' });
  }
  const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return String(h); };

  async function token() {
    const { npsso } = env();
    let t = readTok();
    if (t && npsso && t.npssoHash !== hash(npsso)) t = null;          // a new NPSSO was pasted: start over with it
    if (t && t.accessExp > Date.now()) return t.access;
    if (t && t.refreshExp > Date.now()) {
      try { const n = await tokenRequest({ refresh_token: t.refresh, grant_type: 'refresh_token', token_format: 'jwt', scope: SCOPE });
        n.npssoHash = t.npssoHash; saveTok(n); return n.access; } catch { /* fall back to NPSSO */ }
    }
    if (!npsso) throw new Error('No NPSSO token – add PSN_NPSSO=… to the .env file');
    const n = await fromNpsso(npsso); n.npssoHash = hash(npsso); saveTok(n); return n.access;
  }
  async function get(url, access) {
    const r = await fetch(url, { headers: { Authorization: 'Bearer ' + access, 'Accept-Language': 'en-US' } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('PSN request failed (' + r.status + (j.error && j.error.message ? ': ' + j.error.message : '') + ')');
    return j;
  }

  async function sync() {
    const cfg = env();
    state.configured = !!(cfg.npsso || readTok());
    if (!state.configured) { state.ok = false; state.error = ''; emit(); return state; }
    if (state.syncing) return state;
    state.syncing = true; emit();
    try {
      const access = await token();
      let title = null, offset = 0;
      while (!title) {                                        // find the game in your trophy titles
        const page = await get(API + '/users/me/trophyTitles?limit=200&offset=' + offset, access);
        const list = page.trophyTitles || [];
        title = list.find((t) => cfg.titleId ? t.npCommunicationId === cfg.titleId : GAME.test(t.trophyTitleName || ''));
        offset += list.length;
        if (!list.length || offset >= (page.totalItemCount || 0)) break;
      }
      if (!title) {
        state.ok = true; state.title = null; state.trophies = [];
        state.error = cfg.titleId ? 'Title ' + cfg.titleId + ' is not in your trophy list' : 'GTA VI is not in your PSN trophy list yet – start the game once on PS5';
      } else {
        const svc = title.npServiceName || 'trophy2', id = encodeURIComponent(title.npCommunicationId);
        const [defs, mine] = await Promise.all([
          get(API + '/npCommunicationIds/' + id + '/trophyGroups/all/trophies?npServiceName=' + svc, access),
          get(API + '/users/me/npCommunicationIds/' + id + '/trophyGroups/all/trophies?npServiceName=' + svc, access)
        ]);
        const earned = new Map((mine.trophies || []).map((t) => [t.trophyId, t]));
        /* which trophies were already earned at the last sync of this game (to spot new ones) */
        const before = state.title && state.title.id === title.npCommunicationId ? new Set(state.trophies.filter((t) => t.earned).map((t) => t.id)) : null;
        state.title = { id: title.npCommunicationId, name: title.trophyTitleName, platform: title.trophyTitlePlatform, icon: title.trophyTitleIconUrl || '',
                        progress: title.progress, earned: title.earnedTrophies, defined: title.definedTrophies };
        state.trophies = (defs.trophies || []).map((d) => {
          const m = earned.get(d.trophyId) || {};
          return { id: d.trophyId, name: d.trophyName || '', detail: d.trophyDetail || '', type: d.trophyType, hidden: !!d.trophyHidden,
                   earned: !!m.earned, earnedAt: m.earnedDateTime ? Date.parse(m.earnedDateTime) : 0,
                   progress: m.progress != null ? +m.progress : null, target: d.trophyProgressTargetValue != null ? +d.trophyProgressTargetValue : null,
                   icon: d.trophyIconUrl || '', rate: m.trophyEarnedRate != null ? +m.trophyEarnedRate : null };
        });
        /* new since the last sync and earned in the last 30 minutes -> alert for the OBS overlay */
        if (before) {
          const fresh = state.trophies.filter((t) => t.earned && !before.has(t.id) && Date.now() - t.earnedAt < 30 * 60000)
            .sort((a, b) => a.earnedAt - b.earnedAt);
          fresh.forEach((t) => trophyListeners.forEach((f) => { try { f(alertOf(t)); } catch {} }));
        }
        state.ok = true; state.error = '';
      }
      state.syncedAt = Date.now();
    } catch (e) {
      state.ok = false; state.error = String(e && e.message || e);
      if (/NPSSO|login failed/.test(state.error)) { try { fs.rmSync(TOK, { force: true }); } catch {} }
    }
    state.syncing = false;
    fs.writeFile(CACHE, JSON.stringify({ ...state, syncing: false }), () => {});
    emit();
    return state;
  }
  /* the Platinum page can save / remove the token, so nobody has to edit .env by hand */
  function writeEnv(value) {
    let lines = []; try { lines = fs.readFileSync(ENV, 'utf8').split(/\r?\n/); } catch {}
    lines = lines.filter((l) => !/^\s*PSN_NPSSO\s*=/.test(l));
    if (value) lines.unshift('PSN_NPSSO=' + value);
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    fs.writeFileSync(ENV, lines.length ? lines.join('\n') + '\n' : '');
  }
  async function connect(npsso) {
    npsso = String(npsso || '').trim().replace(/^.*"npsso"\s*:\s*"([^"]+)".*$/s, '$1');   // accept the whole {"npsso":"…"} text too
    if (!/^[A-Za-z0-9]{64}$/.test(npsso)) { state.error = 'That is not an NPSSO token – it should be 64 letters and digits'; emit(); return state; }
    writeEnv(npsso);
    try { fs.rmSync(TOK, { force: true }); } catch {}
    start();
    await new Promise((r) => setTimeout(r, 50));
    while (state.syncing) await new Promise((r) => setTimeout(r, 200));
    return state;
  }
  function disconnect() {
    writeEnv('');
    try { fs.rmSync(TOK, { force: true }); fs.rmSync(CACHE, { force: true }); } catch {}
    clearTimeout(timer);
    state = { configured: false, ok: false, error: '', syncing: false, syncedAt: 0, title: null, trophies: [] };
    emit(); start();
    return state;
  }
  function emit() { listeners.forEach((f) => { try { f(state); } catch {} }); }
  function start() {
    clearTimeout(timer);
    const loop = async () => { await sync(); timer = setTimeout(loop, env().minutes * 60000); };
    loop();
  }
  return { start, sync, connect, disconnect, status: () => state, onChange: (f) => listeners.add(f), onTrophy: (f) => trophyListeners.add(f) };
}
