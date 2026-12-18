/* ============================================
   DATABASE LAYER (serverless API + cache)
   - The browser never talks to the database tables directly any more.
   - Public catalogue:      GET  /api/public
   - Customers:             /api/auth, /api/my-orders, /api/checkout
   - Admin (session token): /api/admin-login, /api/admin-db
   - Sync getters read from the cache; async setters call the API.
   ============================================ */

const ADMIN_TOKEN_KEY = 'lojao_admin_token';
const USER_TOKEN_KEY = 'lojao_user_token';

function _tokenValid(token) {
    try {
        const p = JSON.parse(atob(token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/')));
        return typeof p.exp === 'number' && p.exp > Date.now();
    } catch (_) { return false; }
}
function getAdminToken() {
    const t = localStorage.getItem(ADMIN_TOKEN_KEY);
    return t && _tokenValid(t) ? t : '';
}
function getUserToken() {
    const t = localStorage.getItem(USER_TOKEN_KEY);
    return t && _tokenValid(t) ? t : '';
}

async function _api(path, { method = 'GET', body, token } = {}) {
    const res = await fetch(path, {
        method,
        headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    let json = {};
    try { json = await res.json(); } catch (_) {}
    if (!res.ok) {
        const err = new Error(json.message || json.error || ('Erro ' + res.status));
        err.status = res.status; err.payload = json;
        throw err;
    }
    return json;
}

/* Admin database call (needs the admin session). Throws on error. */
async function _admin(q) {
    const token = getAdminToken();
    if (!token) throw new Error('Sessão de administrador expirada');
    try {
        const out = await _api('/api/admin-db', { method: 'POST', body: q, token });
        return out.data;
    } catch (e) {
        if (e.status === 401) {
            localStorage.removeItem(ADMIN_TOKEN_KEY);
            if (!/admin\.html$/.test(location.pathname)) location.href = 'admin.html';
        }
        throw e;
    }
}

const DB = {
    cache: {
        products: [],
        orders: [],
        users: [],
        coupons: [],
        settings: null
    },
    ready: false,
    bootstrapPromise: null,

    // ----- Bootstrap -----
    async bootstrap(opts = {}) {
        if (this.ready && !opts.force) return;
        if (this.bootstrapPromise && !opts.force) return this.bootstrapPromise;

        this.bootstrapPromise = (async () => {
            try {
                const pub = await _api('/api/public');
                this.cache.products = (pub.products || []).map(this._normalizeProduct);
                this.cache.coupons = (pub.coupons || []).map(this._normalizeCoupon);
                this.cache.settings = pub.settings || null;

                if (getAdminToken()) {
                    // admin: everything (orders and customers are only reachable with the admin session)
                    const [orders, users, allCoupons] = await Promise.all([
                        _admin({ table: 'orders', op: 'select', order: [{ col: 'created_at', asc: false }] }),
                        _admin({ table: 'users', op: 'select', order: [{ col: 'id', asc: false }] }),
                        _admin({ table: 'coupons', op: 'select' })
                    ]);
                    this.cache.orders = (orders || []).map(this._normalizeOrder);
                    this.cache.users = (users || []).map(this._normalizeUser);
                    this.cache.coupons = (allCoupons || []).map(this._normalizeCoupon);
                } else if (getUserToken()) {
                    const mine = await _api('/api/my-orders', { token: getUserToken() }).catch(() => ({ orders: [] }));
                    this.cache.orders = (mine.orders || []).map(this._normalizeOrder);
                }
                this.ready = true;
            } catch (err) {
                console.error('DB bootstrap failed:', err);
                this.ready = true; // mark ready anyway so app doesn't hang
            }
        })();
        return this.bootstrapPromise;
    },

    _normalizeOrder(o) {
        return {
            id: o.id,
            customer: o.customer,
            items: o.items,
            subtotal: parseFloat(o.subtotal),
            discount: parseFloat(o.discount || 0),
            shipping: parseFloat(o.shipping || 0),
            total: parseFloat(o.total),
            paymentMethod: o.payment_method,
            coupon: o.coupon,
            status: o.status,
            date: o.created_at,
            updatedAt: o.updated_at
        };
    },
    _normalizeUser(u) {
        return {
            id: u.id, name: u.name, email: u.email, phone: u.phone, cpf: u.cpf,
            birthdate: u.birthdate, gender: u.gender,
            addresses: u.addresses || [], wishlist: u.wishlist || [],
            registeredAt: u.created_at || u.registeredAt
        };
    },
    _normalizeCoupon(c) {
        return {
            code: c.code, label: c.label, type: c.type,
            discount: parseFloat(c.discount), minValue: parseFloat(c.min_value),
            freeShipping: !!c.free_shipping, active: !!c.active
        };
    },

    // ----- PRODUCTS -----
    _normalizeProduct(row) {
        return {
            id: row.id,
            name: row.name,
            category: row.category,
            subcategory: row.subcategory,
            price: parseFloat(row.price),
            oldPrice: row.old_price ? parseFloat(row.old_price) : null,
            installments: row.installments,
            sizes: row.sizes || [],
            colors: row.colors || [],
            rating: parseFloat(row.rating) || 5.0,
            reviews: row.reviews || 0,
            stock: row.stock || 0,
            badge: row.badge,
            image: row.image,
            bestseller: !!row.bestseller,
            featured: !!row.featured
        };
    },

    _serializeProduct(p) {
        return {
            name: p.name,
            category: p.category,
            subcategory: p.subcategory,
            price: p.price,
            old_price: p.oldPrice || null,
            installments: p.installments,
            sizes: p.sizes || [],
            colors: p.colors || [],
            rating: p.rating || 5.0,
            reviews: p.reviews || 0,
            stock: p.stock || 0,
            badge: p.badge || null,
            image: p.image,
            bestseller: !!p.bestseller,
            featured: !!p.featured
        };
    },

    async addProduct(product) {
        const data = await _admin({ table: 'products', op: 'insert', values: this._serializeProduct(product), single: true });
        const normalized = this._normalizeProduct(data);
        this.cache.products.push(normalized);
        return normalized;
    },

    async updateProduct(id, product) {
        const payload = this._serializeProduct(product);
        payload.updated_at = new Date().toISOString();
        const data = await _admin({ table: 'products', op: 'update', values: payload, match: { id }, single: true });
        const normalized = this._normalizeProduct(data);
        const idx = this.cache.products.findIndex(p => p.id === id);
        if (idx > -1) this.cache.products[idx] = normalized;
        return normalized;
    },

    async deleteProduct(id) {
        await _admin({ table: 'products', op: 'delete', match: { id } });
        this.cache.products = this.cache.products.filter(p => p.id !== id);
    },

    // Stock is now reserved on the server inside the checkout transaction; kept for compatibility.
    async decrementStock() { /* no-op */ },

    // ----- ORDERS -----
    async createOrder(orderData) {
        // The server recomputes prices, coupon, shipping and reserves stock. Totals sent here are ignored.
        const out = await _api('/api/checkout', {
            method: 'POST',
            token: getUserToken() || undefined,
            body: {
                items: (orderData.items || []).map(i => ({ id: i.id, quantity: i.quantity, size: i.size, color: i.color })),
                coupon: orderData.coupon || null,
                paymentMethod: orderData.paymentMethod
            }
        });
        const o = out.order;
        const order = {
            id: o.id, customer: o.customer, items: o.items, subtotal: o.subtotal, discount: o.discount,
            shipping: o.shipping, total: o.total, paymentMethod: o.paymentMethod, coupon: o.coupon,
            status: o.status, date: o.date
        };
        this.cache.orders.unshift(order);
        return order;
    },

    async updateOrderStatus(orderId, status) {
        await _admin({ table: 'orders', op: 'update', values: { status, updated_at: new Date().toISOString() }, match: { id: orderId } });
        const o = this.cache.orders.find(x => x.id === orderId);
        if (o) {
            o.status = status;
            o.updatedAt = new Date().toISOString();
        }
    },

    async deleteOrder(orderId) {
        await _admin({ table: 'orders', op: 'delete', match: { id: orderId } });
        this.cache.orders = this.cache.orders.filter(o => o.id !== orderId);
    },

    // ----- USERS (customer accounts, handled by /api/auth) -----
    async registerUser(userData) {
        try {
            const out = await _api('/api/auth?action=register', { method: 'POST', body: userData });
            return { success: true, user: out.user, token: out.token };
        } catch (e) {
            return { success: false, message: e.message };
        }
    },

    async loginUser(email, password) {
        try {
            const out = await _api('/api/auth?action=login', { method: 'POST', body: { email, password } });
            localStorage.setItem(USER_TOKEN_KEY, out.token);
            return { success: true, user: out.user };
        } catch (e) {
            return { success: false, message: e.message || 'E-mail ou senha incorretos' };
        }
    },

    async updateUser(userId, updates, currentPassword) {
        const token = getUserToken();
        if (!token) throw new Error('Sessão expirada. Entre novamente.');
        const out = await _api('/api/auth?action=update', { method: 'POST', token, body: { updates, currentPassword } });
        return out.user;
    },

    // ----- COUPONS (admin) -----
    async saveCoupon(coupon, originalCode = null) {
        const payload = {
            code: coupon.code,
            label: coupon.label,
            type: coupon.type,
            discount: coupon.discount,
            min_value: coupon.minValue,
            free_shipping: !!coupon.freeShipping,
            active: !!coupon.active
        };
        if (originalCode && originalCode !== coupon.code) {
            // Code changed: delete old, insert new
            await this.deleteCoupon(originalCode);
        }
        const data = await _admin({ table: 'coupons', op: 'upsert', values: payload, single: true });
        const c = this._normalizeCoupon(data);
        const idx = this.cache.coupons.findIndex(x => x.code === c.code);
        if (idx > -1) this.cache.coupons[idx] = c;
        else this.cache.coupons.push(c);
        return c;
    },

    async deleteCoupon(code) {
        await _admin({ table: 'coupons', op: 'delete', match: { code } });
        this.cache.coupons = this.cache.coupons.filter(c => c.code !== code);
    },

    // ----- SETTINGS (admin) -----
    async saveSettings(settings) {
        const clean = { ...settings };
        delete clean.adminUsername;
        delete clean.adminPassword;
        await _admin({ table: 'settings', op: 'upsert', values: { id: 1, data: clean, updated_at: new Date().toISOString() } });
        this.cache.settings = clean;
    },

    // ----- IMAGE UPLOAD (admin, via a signed upload URL) -----
    async uploadImage(file) {
        const ext = file.name.split('.').pop().toLowerCase();
        const { path, token } = await _admin({ table: 'products', op: 'sign-upload', ext });
        const { error } = await supabaseClient.storage
            .from('product-images')
            .uploadToSignedUrl(path, token, file);
        if (error) throw error;
        const { data: { publicUrl } } = supabaseClient.storage
            .from('product-images')
            .getPublicUrl(path);
        return publicUrl;
    },

    // ----- STATS (admin dashboard) -----
    getStats() {
        const products = this.cache.products;
        const orders = this.cache.orders;
        const users = this.cache.users;
        const totalRevenue = orders
            .filter(o => o.status !== 'cancelled')
            .reduce((sum, o) => sum + (o.total || 0), 0);
        const ordersByStatus = {};
        ['pending', 'processing', 'shipped', 'delivered', 'cancelled'].forEach(s => {
            ordersByStatus[s] = orders.filter(o => o.status === s).length;
        });
        const lowStock = products.filter(p => (p.stock || 0) < 10);
        return {
            totalProducts: products.length,
            totalOrders: orders.length,
            totalUsers: users.length,
            totalRevenue,
            pendingOrders: ordersByStatus.pending || 0,
            ordersByStatus,
            lowStock: lowStock.length,
            lowStockItems: lowStock,
            productsByCategory: {
                masculino: products.filter(p => p.category === 'masculino').length,
                feminino: products.filter(p => p.category === 'feminino').length,
                infantil: products.filter(p => p.category === 'infantil').length,
                'plus-size': products.filter(p => p.category === 'plus-size').length,
                acessorios: products.filter(p => p.category === 'acessorios').length,
                calcados: products.filter(p => p.category === 'calcados').length,
                lingerie: products.filter(p => p.category === 'lingerie').length
            }
        };
    },

    // ----- SEED (one-time, run from console) -----
    async seedFromDefault() {
        if (typeof DEFAULT_PRODUCTS === 'undefined') return;
        const existing = this.cache.products;
        if (existing.length > 0) {
            console.log('Products already exist, skipping seed.');
            return;
        }
        for (const p of DEFAULT_PRODUCTS) {
            try {
                await this.addProduct(p);
            } catch (e) {
                console.error('Seed error:', e);
            }
        }
        console.log('Seed complete:', this.cache.products.length, 'products');
    }
};
