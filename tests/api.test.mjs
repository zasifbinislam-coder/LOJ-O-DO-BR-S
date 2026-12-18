import test from 'node:test';
import assert from 'node:assert/strict';

process.env.SESSION_SECRET = 'y'.repeat(40);
process.env.ADMIN_USERNAME = 'shopadmin';
process.env.ADMIN_PASSWORD = 'correct horse battery staple';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key-for-tests';

const lib = await import('../api/_lib.js');
const adminLogin = (await import('../api/admin-login.js')).default;
const adminDb = (await import('../api/admin-db.js')).default;
const checkout = (await import('../api/checkout.js')).default;
const auth = (await import('../api/auth.js')).default;
const myOrders = (await import('../api/my-orders.js')).default;

function mock(method, body, headers = {}, ip = '9.9.9.9', query = {}) {
  const req = { method, body, query, headers: { 'x-forwarded-for': ip, ...headers }, socket: {} };
  const res = { code: 200, payload: null, setHeader() {}, status(c) { this.code = c; return this; }, json(p) { this.payload = p; return this; } };
  return { req, res };
}
const call = async (fn, ...a) => { const m = mock(...a); await fn(m.req, m.res); return m.res; };

test('password hashing: scrypt round trip, wrong password, legacy plaintext', async () => {
  const h = await lib.hashPassword('s3cret!');
  assert.match(h, /^scrypt\$/);
  assert.deepEqual(await lib.checkPassword('s3cret!', h), { ok: true, legacy: false });
  assert.equal((await lib.checkPassword('nope', h)).ok, false);
  assert.deepEqual(await lib.checkPassword('plain', 'plain'), { ok: true, legacy: true });   // old account, gets upgraded at login
  assert.equal((await lib.checkPassword('plain', 'other')).ok, false);
});

test('tokens: kind is enforced, tampering and expiry rejected', () => {
  const t = lib.signToken('user', 7, 1);
  assert.equal(lib.readToken(t, 'user').sub, '7');
  assert.equal(lib.readToken(t, 'admin'), null);               // a customer token is not an admin token
  assert.equal(lib.readToken(t + 'x', 'user'), null);
  const [p, s] = t.split('.');
  const forged = Buffer.from(JSON.stringify({ k: 'admin', sub: 'admin', exp: Date.now() + 1e9 })).toString('base64url') + '.' + s;
  assert.equal(lib.readToken(forged, 'admin'), null);
  assert.equal(lib.readToken(lib.signToken('admin', 'admin', -1), 'admin'), null);
});

test('admin login uses env credentials and is rate limited', async () => {
  let r = await call(adminLogin, 'POST', { username: 'shopadmin', password: 'wrong' }, {}, '1.1.1.1');
  assert.equal(r.code, 401);
  r = await call(adminLogin, 'POST', { username: 'admin', password: 'REMOVED-PASSWORD' }, {}, '1.1.1.2');   // the old public default must not work
  assert.equal(r.code, 401);
  r = await call(adminLogin, 'POST', { username: 'shopadmin', password: 'correct horse battery staple' }, {}, '1.1.1.3');
  assert.equal(r.code, 200);
  assert.ok(lib.readToken(r.payload.token, 'admin'));
  let last;
  for (let i = 0; i < 12; i++) last = (await call(adminLogin, 'POST', { username: 'x', password: 'y' }, {}, '1.1.1.4')).code;
  assert.equal(last, 429);
});

test('admin-db: needs an ADMIN token, whitelists tables and ops', async () => {
  assert.equal((await call(adminDb, 'POST', { table: 'users', op: 'select' })).code, 401);
  const userTok = lib.signToken('user', 1, 1);
  assert.equal((await call(adminDb, 'POST', { table: 'users', op: 'select' }, { authorization: 'Bearer ' + userTok }, '2.2.2.1')).code, 401);
  const h = { authorization: 'Bearer ' + lib.signToken('admin', 'admin', 1) };
  assert.equal((await call(adminDb, 'POST', { table: 'users', op: 'update', values: { password: 'x' }, match: { id: 1 } }, h, '2.2.2.2')).code, 400);
  assert.equal((await call(adminDb, 'POST', { table: 'pg_shadow', op: 'select' }, h, '2.2.2.3')).code, 400);
  assert.equal((await call(adminDb, 'POST', { table: 'products', op: 'delete' }, h, '2.2.2.4')).code, 400);
});

test('checkout validates the request before reading prices', async () => {
  const bad = [
    { items: [], paymentMethod: 'PIX' },
    { items: [{ id: 1, quantity: 1 }], paymentMethod: 'Bitcoin' },
    { items: [{ id: 'x', quantity: 1 }], paymentMethod: 'PIX' },
    { items: [{ id: 1, quantity: 0 }], paymentMethod: 'PIX' },
    { items: [{ id: 1, quantity: 100 }], paymentMethod: 'PIX' },
  ];
  let n = 10;
  for (const b of bad) assert.equal((await call(checkout, 'POST', b, {}, `3.3.3.${n++}`)).code, 400);
});

test('auth: input validation and session requirement', async () => {
  assert.equal((await call(auth, 'POST', { email: 'not-an-email', name: 'Ana', password: 'abcdef' }, {}, '4.4.4.1', { action: 'register' })).code, 400);
  assert.equal((await call(auth, 'POST', { email: 'a@b.co', name: 'Ana', password: '123' }, {}, '4.4.4.2', { action: 'register' })).code, 400);
  assert.equal((await call(auth, 'POST', {}, {}, '4.4.4.3', { action: 'me' })).code, 401);
  assert.equal((await call(myOrders, 'GET', undefined, {}, '4.4.4.4')).code, 401);
});
