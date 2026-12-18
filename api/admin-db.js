/* POST /api/admin-db — admin-only database proxy (needs the admin session token as a Bearer token).
   Body: { table, op: select|insert|update|upsert|delete|sign-upload, values?, match?, onConflict?, order?, single? } */
import { sb, readToken, bearer, readJson, rateLimited, send, SUPABASE_URL, configured } from './_lib.js';

const RULES = {
  products: ['select', 'insert', 'update', 'delete'],
  orders:   ['select', 'update', 'delete'],
  users:    ['select', 'delete'],
  coupons:  ['select', 'upsert', 'delete'],
  settings: ['select', 'upsert'],
};
const IDENT = /^[a-z_][a-z0-9_]{0,62}$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });
  if (!readToken(bearer(req), 'admin')) return send(res, 401, { error: 'unauthorized' });
  if (!configured()) return send(res, 500, { error: 'server not configured' });
  if (rateLimited(req, 'admin-db', 400, 60 * 1000)) return send(res, 429, { error: 'slow down' });
  let q; try { q = await readJson(req, 3_000_000); } catch (_) { return send(res, 400, { error: 'bad request' }); }

  // signed upload URL for product images (bucket stays closed to anonymous writes)
  if (q.op === 'sign-upload') {
    const ext = String(q.ext || '').toLowerCase();
    if (!['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return send(res, 400, { error: 'bad file type' });
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/upload/sign/product-images/${path}`, {
      method: 'POST', headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' }, body: '{}',
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url) return send(res, 502, { error: 'could not sign upload' });
    const token = new URL(j.url, SUPABASE_URL).searchParams.get('token');
    return send(res, 200, { data: { path, token } });
  }

  const { table, op } = q;
  if (!RULES[table] || !RULES[table].includes(op)) return send(res, 400, { error: 'operation not allowed' });

  const params = new URLSearchParams();
  const match = q.match && typeof q.match === 'object' ? q.match : {};
  for (const k of Object.keys(match)) {
    if (!IDENT.test(k)) return send(res, 400, { error: 'bad column' });
    params.append(k, `eq.${String(match[k])}`);
  }
  if ((op === 'update' || op === 'delete') && Object.keys(match).length === 0) return send(res, 400, { error: 'match filter required' });

  let method = 'GET', body, prefer;
  if (op === 'select') {
    params.set('select', '*');
    for (const o of Array.isArray(q.order) ? q.order : []) {
      if (!o || !IDENT.test(String(o.col))) return send(res, 400, { error: 'bad order column' });
      params.append('order', `${o.col}.${o.asc === false ? 'desc' : 'asc'}`);
    }
  } else if (op === 'delete') { method = 'DELETE'; prefer = 'return=representation'; }
  else {
    if (q.values == null || typeof q.values !== 'object') return send(res, 400, { error: 'values required' });
    let values = q.values;
    if (table === 'settings') {                // the admin login lives in env vars now, never in the database
      const strip = (v) => { const c = { ...(v || {}) }; delete c.adminUsername; delete c.adminPassword; return c; };
      values = Array.isArray(values) ? values.map((r) => ({ ...r, data: strip(r.data) })) : { ...values, data: strip(values.data) };
    }
    body = values; prefer = 'return=representation';
    if (op === 'insert') method = 'POST';
    if (op === 'update') method = 'PATCH';
    if (op === 'upsert') {
      method = 'POST'; prefer = 'resolution=merge-duplicates,return=representation';
      if (q.onConflict) {
        const cols = String(q.onConflict).split(',');
        if (!cols.every((c) => IDENT.test(c))) return send(res, 400, { error: 'bad onConflict' });
        params.set('on_conflict', cols.join(','));
      }
    }
  }

  try {
    let data = await sb(`${table}?${params}`, { method, body, prefer });
    if (table === 'users' && Array.isArray(data)) data = data.map(({ password, ...rest }) => rest);   // never return password hashes
    if (q.single) data = Array.isArray(data) ? (data[0] ?? null) : data;
    return send(res, 200, { data });
  } catch (e) {
    return send(res, e.status && e.status < 500 && e.status !== 401 && e.status !== 403 ? e.status : 502, { error: e.message || 'database error' });
  }
}
