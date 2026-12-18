/* POST /api/auth?action=register|login|me|update  — customer accounts.
   Passwords are stored as scrypt hashes; old plaintext accounts are upgraded on their next login.
   Returns { user, token } where token is a signed 30-day session (send it as `Authorization: Bearer`). */
import { sb, hashPassword, checkPassword, signToken, readToken, bearer, readJson, rateLimited, send, str, publicUser, configured } from './_lib.js';

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const DAYS = 30;

async function userByEmail(email) {
  const enc = encodeURIComponent;
  for (const e of new Set([email, email.toLowerCase()])) {
    const rows = await sb(`users?select=*&email=eq.${enc(e)}&limit=1`);
    if (rows && rows[0]) return rows[0];
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });
  if (!configured()) return send(res, 500, { error: 'server not configured' });
  let b; try { b = await readJson(req, 60000); } catch (_) { return send(res, 400, { error: 'bad request' }); }
  const action = String((req.query && req.query.action) || b.action || '');

  try {
    if (action === 'register') {
      if (rateLimited(req, 'register', 10, 60 * 60 * 1000)) return send(res, 429, { error: 'too many attempts' });
      const email = str(b.email, 254).trim(), name = str(b.name, 120).trim(), password = String(b.password || '');
      if (!EMAIL_RE.test(email)) return send(res, 400, { message: 'E-mail inválido' });
      if (name.length < 2) return send(res, 400, { message: 'Nome inválido' });
      if (password.length < 6 || password.length > 200) return send(res, 400, { message: 'A senha deve ter pelo menos 6 caracteres' });
      if (await userByEmail(email)) return send(res, 409, { message: 'E-mail já cadastrado' });
      const rows = await sb('users', { method: 'POST', prefer: 'return=representation', body: {
        name, email, phone: str(b.phone, 30) || null, cpf: str(b.cpf, 20) || null,
        password: await hashPassword(password), addresses: [], wishlist: [] } });
      const user = rows[0];
      return send(res, 200, { user: publicUser(user), token: signToken('user', user.id, DAYS * 24) });
    }

    if (action === 'login') {
      if (rateLimited(req, 'user-login', 10, 10 * 60 * 1000)) return send(res, 429, { message: 'Muitas tentativas. Tente novamente mais tarde.' });
      const email = str(b.email, 254).trim();
      const user = email ? await userByEmail(email) : null;
      const chk = user ? await checkPassword(String(b.password || ''), user.password) : { ok: false };
      if (!user || !chk.ok) return send(res, 401, { message: 'E-mail ou senha incorretos' });
      if (chk.legacy) await sb(`users?id=eq.${user.id}`, { method: 'PATCH', body: { password: await hashPassword(String(b.password)) } });
      return send(res, 200, { user: publicUser(user), token: signToken('user', user.id, DAYS * 24) });
    }

    // everything below needs a session
    const sess = readToken(bearer(req), 'user');
    if (!sess) return send(res, 401, { message: 'Sessão expirada. Entre novamente.' });
    const rows = await sb(`users?select=*&id=eq.${encodeURIComponent(sess.sub)}&limit=1`);
    const user = rows && rows[0];
    if (!user) return send(res, 401, { message: 'Conta não encontrada' });

    if (action === 'me') return send(res, 200, { user: publicUser(user) });

    if (action === 'update') {
      const u = b.updates || {}, patch = {};
      if ('name' in u) { const n = str(u.name, 120).trim(); if (n.length < 2) return send(res, 400, { message: 'Nome inválido' }); patch.name = n; }
      if ('phone' in u) patch.phone = str(u.phone, 30) || null;
      if ('cpf' in u) patch.cpf = str(u.cpf, 20) || null;
      if ('birthdate' in u) patch.birthdate = /^\d{4}-\d{2}-\d{2}$/.test(String(u.birthdate)) ? u.birthdate : null;
      if ('gender' in u) patch.gender = str(u.gender, 20) || null;
      if ('wishlist' in u) {
        if (!Array.isArray(u.wishlist) || u.wishlist.length > 500) return send(res, 400, { message: 'Lista inválida' });
        patch.wishlist = u.wishlist.map(Number).filter(Number.isFinite);
      }
      if ('addresses' in u) {
        if (!Array.isArray(u.addresses) || u.addresses.length > 20) return send(res, 400, { message: 'Endereços inválidos' });
        patch.addresses = u.addresses.map((a) => Object.fromEntries(Object.entries(a || {}).slice(0, 20).map(([k, v]) => [str(k, 40), str(v, 200)])));
      }
      if ('password' in u) {
        const np = String(u.password || '');
        if (np.length < 6 || np.length > 200) return send(res, 400, { message: 'A senha deve ter pelo menos 6 caracteres' });
        if (!(await checkPassword(String(b.currentPassword || ''), user.password)).ok) return send(res, 403, { message: 'Senha atual incorreta' });
        patch.password = await hashPassword(np);
      }
      if (Object.keys(patch).length === 0) return send(res, 200, { user: publicUser(user) });
      const out = await sb(`users?id=eq.${user.id}`, { method: 'PATCH', body: patch, prefer: 'return=representation' });
      return send(res, 200, { user: publicUser(out[0]) });
    }

    return send(res, 400, { error: 'unknown action' });
  } catch (e) {
    if (e && e.code === '23505') return send(res, 409, { message: 'E-mail já cadastrado' });
    return send(res, 502, { message: 'Erro no servidor. Tente novamente.' });
  }
}
