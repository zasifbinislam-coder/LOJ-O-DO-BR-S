/* POST /api/admin-login {username, password} -> {token}  (12 h session). Credentials come from env vars. */
import { safeEqual, signToken, rateLimited, readJson, send } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });
  if (rateLimited(req, 'admin-login', 8, 10 * 60 * 1000)) return send(res, 429, { error: 'too many attempts' });
  let b; try { b = await readJson(req, 2000); } catch (_) { return send(res, 400, { error: 'bad request' }); }
  const u = process.env.ADMIN_USERNAME, p = process.env.ADMIN_PASSWORD;
  if (!u || !p) return send(res, 500, { error: 'admin login not configured' });
  // evaluate both so timing does not reveal which one was wrong
  const okU = safeEqual(String(b.username || ''), u), okP = safeEqual(String(b.password || ''), p);
  if (!(okU && okP)) return send(res, 401, { error: 'invalid credentials' });
  const token = signToken('admin', 'admin', 12);
  if (!token) return send(res, 500, { error: 'server not configured (SESSION_SECRET)' });
  return send(res, 200, { token });
}
