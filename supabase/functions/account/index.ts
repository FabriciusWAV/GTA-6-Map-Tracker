// VI Map Tracker – account actions that need the service role (GDPR "delete my account").
// POST { action: 'delete' } with the signed-in user's token:
//   1. deletes every file in vi-map-images/<user id>/   (screenshots)
//   2. deletes the auth user – vi_map_saves, vi_map_psn and vi_map_live go with it (on delete cascade)
// verify_jwt is off: the function checks the user itself, like supabase/functions/psn.

const SB = Deno.env.get('SUPABASE_URL')!;
const SRK = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const BUCKET = 'vi-map-images';
const ORIGINS = ['https://fabriciuswav.github.io', 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5190'];

function cors(req: Request) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}
const admin = { apikey: SRK, Authorization: 'Bearer ' + SRK };

Deno.serve(async (req) => {
  const H = cors(req);
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...H, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  const u = await fetch(SB + '/auth/v1/user', { headers: { Authorization: req.headers.get('Authorization') || '', apikey: ANON } });
  if (!u.ok) return json({ error: 'Sign in first' }, 401);
  const uid = (await u.json()).id as string;
  const body = await req.json().catch(() => ({}));

  if (body.action !== 'delete') return json({ error: 'Unknown action' }, 400);

  /* screenshots: list the user's folder and remove everything in it */
  let removed = 0;
  for (let round = 0; round < 20; round++) {
    const l = await fetch(SB + '/storage/v1/object/list/' + BUCKET, { method: 'POST', headers: { ...admin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix: uid + '/', limit: 1000 }) });
    const files = l.ok ? await l.json() : [];
    if (!files.length) break;
    const d = await fetch(SB + '/storage/v1/object/' + BUCKET, { method: 'DELETE', headers: { ...admin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefixes: files.map((f: { name: string }) => uid + '/' + f.name) }) });
    if (!d.ok) return json({ error: 'Could not delete your pictures (' + d.status + ')' }, 500);
    removed += files.length;
  }

  /* the account itself; the tracker tables cascade */
  const r = await fetch(SB + '/auth/v1/admin/users/' + uid, { method: 'DELETE', headers: admin });
  if (!r.ok) return json({ error: 'Could not delete the account (' + r.status + ')' }, 500);
  return json({ deleted: true, files: removed });
});
