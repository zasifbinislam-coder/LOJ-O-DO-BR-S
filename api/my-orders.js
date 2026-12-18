/* GET /api/my-orders — the signed-in customer's own orders. */
import { sb, readToken, bearer, send, configured } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'method not allowed' });
  if (!configured()) return send(res, 500, { error: 'server not configured' });
  const sess = readToken(bearer(req), 'user');
  if (!sess) return send(res, 401, { error: 'unauthorized' });
  try {
    const users = await sb(`users?select=id,email&id=eq.${encodeURIComponent(sess.sub)}&limit=1`);
    const u = users && users[0];
    if (!u) return send(res, 401, { error: 'unauthorized' });
    const orders = await sb(`orders?select=*&user_id=eq.${u.id}&order=created_at.desc`);
    return send(res, 200, { orders });
  } catch (_) { return send(res, 502, { error: 'could not load orders' }); }
}
