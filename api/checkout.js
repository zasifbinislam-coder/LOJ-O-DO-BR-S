/* ============================================================
   POST /api/checkout — creates an order.

   Prices, coupon discount, shipping and stock all come from the DATABASE; the
   browser only says which products and quantities it wants. Stock is reserved
   and the order inserted in ONE database transaction (function place_order),
   so two buyers cannot oversell the last item.

   Body: { items:[{id, quantity, size?, color?}], coupon?, paymentMethod }
   Optional `Authorization: Bearer <user token>` links the order to the account.
   ============================================================ */
import crypto from 'crypto';
import { sb, readToken, bearer, readJson, rateLimited, send, str, round2, configured } from './_lib.js';

const PAYMENTS = new Set(['PIX', 'Cartão de Crédito', 'Boleto Bancário', 'Cartão de Débito', 'Mercado Pago', 'WhatsApp']);
const SHIPPING_FLAT = 19.9;

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });
  if (!configured()) return send(res, 500, { error: 'server not configured' });
  if (rateLimited(req, 'checkout', 20, 10 * 60 * 1000)) return send(res, 429, { error: 'too many orders, try later' });
  let b; try { b = await readJson(req, 50000); } catch (_) { return send(res, 400, { error: 'bad request' }); }

  if (!PAYMENTS.has(b.paymentMethod)) return send(res, 400, { error: 'invalid payment method' });
  if (!Array.isArray(b.items) || b.items.length === 0 || b.items.length > 50) return send(res, 400, { error: 'invalid items' });
  const lines = [];
  for (const i of b.items) {
    const id = Number(i.id), quantity = Number(i.quantity);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return send(res, 400, { error: 'invalid items' });
    lines.push({ id, quantity, size: str(i.size, 30), color: str(i.color, 40) });
  }

  try {
    const ids = [...new Set(lines.map((l) => l.id))];
    const products = await sb(`products?select=id,name,price,image,stock&id=in.(${ids.join(',')})`);
    const byId = new Map(products.map((p) => [p.id, p]));
    if (ids.some((id) => !byId.has(id))) return send(res, 409, { error: 'product_not_found' });

    let subtotal = 0;
    const items = lines.map((l) => {
      const p = byId.get(l.id), price = Number(p.price);
      subtotal += price * l.quantity;
      return { id: p.id, name: p.name, price, image: p.image, quantity: l.quantity, size: l.size, color: l.color };
    });
    subtotal = round2(subtotal);

    const settingsRow = await sb('settings?select=data&id=eq.1');
    const settings = (settingsRow && settingsRow[0] && settingsRow[0].data) || {};
    const freeMin = Number(settings.freeShippingMin) > 0 ? Number(settings.freeShippingMin) : 199;
    let shipping = subtotal >= freeMin ? 0 : SHIPPING_FLAT, discount = 0, couponUsed = null;

    if (b.coupon) {
      const code = str(b.coupon, 40).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      const rows = code ? await sb(`coupons?select=*&code=eq.${encodeURIComponent(code)}&active=eq.true`) : [];
      const c = rows && rows[0];
      if (c && subtotal >= Number(c.min_value || 0)) {
        couponUsed = c.code;
        if (c.free_shipping) shipping = 0;
        discount = round2(subtotal * Number(c.discount || 0));
      }
    }
    const total = round2(Math.max(0, subtotal - discount + shipping));

    // customer: signed-in account, otherwise an anonymous buyer
    let customer = { name: 'Cliente Anônimo', email: '', phone: '' }, userId = null;
    const sess = readToken(bearer(req), 'user');
    if (sess) {
      const u = (await sb(`users?select=id,name,email,phone&id=eq.${encodeURIComponent(sess.sub)}&limit=1`))[0];
      if (u) { userId = u.id; customer = { name: u.name, email: u.email, phone: u.phone || '' }; }
    }

    const id = 'BRAS' + String(crypto.randomInt(0, 1e8)).padStart(8, '0');
    try {
      await sb('rpc/place_order', { method: 'POST', body: {
        p_id: id, p_user_id: userId, p_customer: customer, p_items: items,
        p_subtotal: subtotal, p_discount: discount, p_shipping: shipping, p_total: total,
        p_payment: b.paymentMethod, p_coupon: couponUsed,
      } });
    } catch (e) {
      const m = /out_of_stock:(\d+)/.exec(e.message || '');
      if (m) return send(res, 409, { error: 'out_of_stock', productId: Number(m[1]) });
      const n = /product_not_found:(\d+)/.exec(e.message || '');
      if (n) return send(res, 409, { error: 'product_not_found', productId: Number(n[1]) });
      throw e;
    }
    return send(res, 200, { order: { id, customer, items, subtotal, discount, shipping, total, paymentMethod: b.paymentMethod, coupon: couponUsed, status: 'pending', date: new Date().toISOString() } });
  } catch (_) {
    return send(res, 502, { error: 'could not create the order' });
  }
}
