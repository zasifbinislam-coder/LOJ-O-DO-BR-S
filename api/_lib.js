/* Shared helpers for the serverless API (Vercel functions, no dependencies).
   Env (Vercel → Settings → Environment Variables):
     SUPABASE_SERVICE_ROLE_KEY   server only, never in the browser
     SESSION_SECRET              long random string (>= 16 chars) used to sign sessions
     ADMIN_USERNAME, ADMIN_PASSWORD   the shop admin login (choose NEW values)
     SUPABASE_URL                optional, defaults to the project URL below
   Missing secrets make the related endpoints refuse requests (fail closed). */
import crypto from 'crypto';

export const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://wnrxbzoeabmfzwsannkg.supabase.co').replace(/\/+$/, '');
const SERVICE_KEY = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
const secret = () => { const s = process.env.SESSION_SECRET; return s && s.length >= 16 ? s : null; };

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();

/* ---------- constant-time compare ---------- */
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  return crypto.timingSafeEqual(sha(a), sha(b));
}

/* ---------- signed session tokens: base64url(payload).hmac ---------- */
export function signToken(kind, sub, hours) {
  const key = secret();
  if (!key) return null;
  const payload = Buffer.from(JSON.stringify({ k: kind, sub: String(sub), exp: Date.now() + hours * 3600 * 1000, r: crypto.randomBytes(6).toString('hex') })).toString('base64url');
  return `${payload}.${crypto.createHmac('sha256', key).update(payload).digest('base64url')}`;
}
export function readToken(token, kind) {
  const key = secret();
  if (!key || typeof token !== 'string') return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expect = crypto.createHmac('sha256', key).update(payload).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (p.k !== kind || typeof p.exp !== 'number' || p.exp <= Date.now()) return null;
    return p;
  } catch (_) { return null; }
}
export const bearer = (req) => {
  const h = req.headers['authorization'] || '';
  return h.startsWith('Bearer ') ? h.slice(7) : '';
};

/* ---------- passwords (scrypt) ---------- */
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k))));
export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return `scrypt$${salt.toString('base64')}$${(await scrypt(pw, salt)).toString('base64')}`;
}
/* Returns { ok, legacy }. `legacy` = stored value was plaintext (old accounts): caller should re-hash. */
export async function checkPassword(pw, stored) {
  if (typeof pw !== 'string' || typeof stored !== 'string' || !pw || !stored) return { ok: false, legacy: false };
  if (!stored.startsWith('scrypt$')) return { ok: safeEqual(pw, stored), legacy: true };
  const [, s, h] = stored.split('$');
  try {
    const got = await scrypt(pw, Buffer.from(s, 'base64'));
    const want = Buffer.from(h, 'base64');
    return { ok: got.length === want.length && crypto.timingSafeEqual(got, want), legacy: false };
  } catch (_) { return { ok: false, legacy: false }; }
}

/* ---------- Supabase REST with the service role ---------- */
export async function sb(path, { method = 'GET', body, prefer } = {}) {
  const key = SERVICE_KEY();
  if (!key) throw Object.assign(new Error('server not configured'), { status: 500 });
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (_) {}
  if (!r.ok) throw Object.assign(new Error((data && (data.message || data.error)) || 'database error'), { status: r.status, code: data && data.code, data });
  return data;
}
export const configured = () => Boolean(SERVICE_KEY());

/* ---------- misc ---------- */
const buckets = new Map();
export function rateLimited(req, key, max, windowMs) {
  const fwd = req.headers['x-forwarded-for'];
  const ip = (fwd ? String(fwd).split(',')[0].trim() : req.socket && req.socket.remoteAddress) || 'unknown';
  const k = `${key}:${ip}`, now = Date.now(), b = buckets.get(k);
  if (!b || b.reset <= now) { buckets.set(k, { n: 1, reset: now + windowMs }); return false; }
  return ++b.n > max;
}
export async function readJson(req, maxBytes = 100000) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > maxBytes) throw new Error('body too large'); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (_) { return {}; }
}
export const send = (res, code, payload) => { res.setHeader('Cache-Control', 'no-store'); return res.status(code).json(payload); };
export const str = (v, max) => (v == null ? '' : String(v)).slice(0, max);
export const round2 = (n) => Math.round(n * 100) / 100;
export const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, phone: u.phone, cpf: u.cpf, birthdate: u.birthdate, gender: u.gender,
  addresses: u.addresses || [], wishlist: u.wishlist || [], registeredAt: u.created_at,
});
