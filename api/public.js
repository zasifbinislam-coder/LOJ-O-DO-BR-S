/* GET /api/public -> catalogue data any visitor may see: products, active coupons, public settings. */
import { sb, send } from './_lib.js';

const PRIVATE_SETTINGS = ['adminUsername', 'adminPassword'];

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'method not allowed' });
  try {
    const [products, coupons, settingsRow] = await Promise.all([
      sb('products?select=*&order=id.asc'),
      sb('coupons?select=*&active=eq.true'),
      sb('settings?select=data&id=eq.1'),
    ]);
    const settings = { ...((settingsRow && settingsRow[0] && settingsRow[0].data) || {}) };
    PRIVATE_SETTINGS.forEach((k) => delete settings[k]);
    res.setHeader('Cache-Control', 'public, s-maxage=5, stale-while-revalidate=30');
    return res.status(200).json({ products, coupons, settings });
  } catch (e) {
    return send(res, 502, { error: 'could not load catalogue' });
  }
}
