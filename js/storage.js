/* ============================================
   STORAGE HELPER — now a thin wrapper around DB (Supabase)
   - Read functions are SYNC (read from DB.cache)
   - Write functions are ASYNC (call DB methods)
   - Cart, current user session, wishlist (guest) stay in localStorage
   ============================================ */

// ===== HTML escaping (use for any text that came from a customer or the database) =====
function escapeHtml(v) {
    return String(v ?? '').replace(/[&<>"']/g, ch =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// ===== ORDERS (sync read from cache, async write) =====
function getOrders() {
    return DB?.cache?.orders || [];
}

async function createOrder(orderData) {
    return await DB.createOrder(orderData);
}

async function updateOrderStatus(orderId, status) {
    return await DB.updateOrderStatus(orderId, status);
}

async function deleteOrder(orderId) {
    return await DB.deleteOrder(orderId);
}

const ORDER_STATUS = {
    pending: { label: 'Aguardando Pagamento', color: '#f59e0b', icon: 'clock' },
    processing: { label: 'Em Separação', color: '#3b82f6', icon: 'box' },
    shipped: { label: 'Enviado', color: '#8b5cf6', icon: 'truck' },
    delivered: { label: 'Entregue', color: '#16a34a', icon: 'check-circle' },
    cancelled: { label: 'Cancelado', color: '#dc2626', icon: 'times-circle' }
};

// ===== USERS =====
function getUsers() {
    return DB?.cache?.users || [];
}

async function registerUser(userData) {
    return await DB.registerUser(userData);
}

async function loginUser(email, password) {
    const result = await DB.loginUser(email, password);
    if (result.success) {
        localStorage.setItem('lojao_current_user', JSON.stringify(result.user));
    }
    return result;
}

function logoutUser() {
    localStorage.removeItem('lojao_current_user');
    localStorage.removeItem('lojao_user_token');
}

function getCurrentUser() {
    const user = localStorage.getItem('lojao_current_user');
    return user ? JSON.parse(user) : null;
}

async function updateCurrentUser(updates, currentPassword) {
    const user = getCurrentUser();
    if (!user) return null;
    const updated = await DB.updateUser(user.id, updates, currentPassword);
    localStorage.setItem('lojao_current_user', JSON.stringify(updated));
    return updated;
}

// ===== ADMIN =====
// The admin login is verified on the server (/api/admin-login). The browser only keeps a
// short-lived signed session token.
async function adminLogin(username, password) {
    try {
        const res = await fetch('/api/admin-login', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        if (!res.ok) return false;
        const { token } = await res.json();
        if (!token) return false;
        localStorage.setItem('lojao_admin_token', token);
        return true;
    } catch {
        return false;
    }
}

function isAdminLoggedIn() {
    return !!getAdminToken();
}

function adminLogout() {
    localStorage.removeItem('lojao_admin_token');
    localStorage.removeItem('lojao_admin_session');
}

// ===== COUPONS =====
function getCoupons() {
    return DB?.cache?.coupons || [];
}

function saveCoupons(coupons) {
    // Legacy compat: replace whole list. Compute diff and apply.
    const current = DB?.cache?.coupons || [];
    const newCodes = new Set(coupons.map(c => c.code));
    const promises = [];
    for (const c of current) {
        if (!newCodes.has(c.code)) {
            promises.push(DB.deleteCoupon(c.code).catch(console.error));
        }
    }
    for (const c of coupons) {
        promises.push(DB.saveCoupon(c).catch(console.error));
    }
    return Promise.all(promises);
}

function getCoupon(code) {
    return getCoupons().find(c => c.code.toUpperCase() === code.toUpperCase() && c.active);
}

// ===== SETTINGS =====
function getSettings() {
    return DB?.cache?.settings || {
        storeName: 'Lojão do Brás Campinas',
        subName: 'MS Shanza Modas',
        pixDiscount: 5,
        freeShippingMin: 199,
        maxInstallments: 10,
        banners: []
    };
}

async function saveSettings(settings) {
    return await DB.saveSettings(settings);
}

// ===== WISHLIST =====
function getWishlist() {
    const user = getCurrentUser();
    if (user) return user.wishlist || [];
    return JSON.parse(localStorage.getItem('lojao_wishlist') || '[]');
}

async function toggleWishlist(productId) {
    const user = getCurrentUser();
    let list = getWishlist();
    if (list.includes(productId)) {
        list = list.filter(id => id !== productId);
    } else {
        list.push(productId);
    }
    if (user) {
        await updateCurrentUser({ wishlist: list });
    } else {
        localStorage.setItem('lojao_wishlist', JSON.stringify(list));
    }
    return list;
}

function isInWishlist(productId) {
    return getWishlist().includes(productId);
}

// ===== STATS =====
function getStats() {
    return DB.getStats();
}

// ===== EXPORT/IMPORT (admin backup) =====
function exportData() {
    return {
        products: DB.cache.products,
        orders: DB.cache.orders,
        users: DB.cache.users,
        coupons: DB.cache.coupons,
        settings: DB.cache.settings,
        exportedAt: new Date().toISOString()
    };
}

async function importData(data) {
    if (data.settings) await DB.saveSettings(data.settings);
    if (data.products) {
        // Delete current and add new
        for (const p of [...DB.cache.products]) {
            try { await DB.deleteProduct(p.id); } catch (e) { console.error(e); }
        }
        for (const p of data.products) {
            const { id, ...rest } = p;
            try { await DB.addProduct(rest); } catch (e) { console.error(e); }
        }
    }
    if (data.coupons) {
        for (const c of [...DB.cache.coupons]) {
            try { await DB.deleteCoupon(c.code); } catch (e) {}
        }
        for (const c of data.coupons) {
            try { await DB.saveCoupon(c); } catch (e) { console.error(e); }
        }
    }
    return true;
}

async function resetAllData() {
    // Clear local session caches
    ['lojao_cart', 'lojao_wishlist', 'lojao_current_user', 'lojao_user_token', 'lojao_admin_token', 'lojao_admin_session'].forEach(k => localStorage.removeItem(k));
    // Clear DB tables
    for (const p of [...DB.cache.products]) {
        try { await DB.deleteProduct(p.id); } catch (e) {}
    }
    for (const o of [...DB.cache.orders]) {
        try { await DB.deleteOrder(o.id); } catch (e) {}
    }
    for (const c of [...DB.cache.coupons]) {
        try { await DB.deleteCoupon(c.code); } catch (e) {}
    }
}
