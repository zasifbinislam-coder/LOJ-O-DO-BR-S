/* ============================================
   STORAGE HELPER - LOJÃO DO BRÁS CAMPINAS
   localStorage-based persistence for:
   - Products, Orders, Users, Coupons, Settings, Wishlist
   ============================================ */

// ===== ORDERS =====
function getOrders() {
    return JSON.parse(localStorage.getItem('lojao_orders') || '[]');
}

function saveOrders(orders) {
    localStorage.setItem('lojao_orders', JSON.stringify(orders));
}

function createOrder(orderData) {
    const orders = getOrders();
    const order = {
        id: 'BRAS' + Date.now().toString().slice(-8),
        date: new Date().toISOString(),
        status: 'pending', // pending, processing, shipped, delivered, cancelled
        ...orderData
    };
    orders.unshift(order);
    saveOrders(orders);
    return order;
}

function updateOrderStatus(orderId, status) {
    const orders = getOrders();
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx > -1) {
        orders[idx].status = status;
        orders[idx].updatedAt = new Date().toISOString();
        saveOrders(orders);
        return true;
    }
    return false;
}

function deleteOrder(orderId) {
    const orders = getOrders().filter(o => o.id !== orderId);
    saveOrders(orders);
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
    return JSON.parse(localStorage.getItem('lojao_users') || '[]');
}

function saveUsers(users) {
    localStorage.setItem('lojao_users', JSON.stringify(users));
}

function registerUser(userData) {
    const users = getUsers();
    if (users.find(u => u.email === userData.email)) {
        return { success: false, message: 'E-mail já cadastrado' };
    }
    const newUser = {
        id: Date.now(),
        registeredAt: new Date().toISOString(),
        addresses: [],
        wishlist: [],
        ...userData
    };
    users.push(newUser);
    saveUsers(users);
    return { success: true, user: newUser };
}

function loginUser(email, password) {
    const user = getUsers().find(u => u.email === email && u.password === password);
    if (user) {
        localStorage.setItem('lojao_current_user', JSON.stringify(user));
        return { success: true, user };
    }
    return { success: false, message: 'E-mail ou senha incorretos' };
}

function logoutUser() {
    localStorage.removeItem('lojao_current_user');
}

function getCurrentUser() {
    const user = localStorage.getItem('lojao_current_user');
    return user ? JSON.parse(user) : null;
}

function updateCurrentUser(updates) {
    const user = getCurrentUser();
    if (!user) return null;
    const users = getUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx > -1) {
        users[idx] = { ...users[idx], ...updates };
        saveUsers(users);
        localStorage.setItem('lojao_current_user', JSON.stringify(users[idx]));
        return users[idx];
    }
    return null;
}

// ===== ADMIN =====
function adminLogin(username, password) {
    const settings = getSettings();
    if (username === settings.adminUsername && password === settings.adminPassword) {
        localStorage.setItem('lojao_admin_session', JSON.stringify({
            loggedIn: true,
            username,
            loginAt: new Date().toISOString()
        }));
        return true;
    }
    return false;
}

function isAdminLoggedIn() {
    const session = localStorage.getItem('lojao_admin_session');
    if (!session) return false;
    try {
        const data = JSON.parse(session);
        return data.loggedIn === true;
    } catch {
        return false;
    }
}

function adminLogout() {
    localStorage.removeItem('lojao_admin_session');
}

// ===== COUPONS =====
const DEFAULT_COUPONS = [
    { code: 'BRAS10', discount: 0.10, label: '10% OFF', minValue: 0, active: true, type: 'percent' },
    { code: 'PRIMEIRACOMPRA', discount: 0.15, label: '15% OFF - Primeira Compra', minValue: 0, active: true, type: 'percent' },
    { code: 'FRETE', discount: 0, label: 'Frete Grátis', minValue: 99, freeShipping: true, active: true, type: 'shipping' },
    { code: 'BLACK20', discount: 0.20, label: '20% OFF Black Friday', minValue: 200, active: false, type: 'percent' }
];

function getCoupons() {
    const stored = localStorage.getItem('lojao_coupons');
    if (!stored) {
        saveCoupons(DEFAULT_COUPONS);
        return DEFAULT_COUPONS;
    }
    try {
        return JSON.parse(stored);
    } catch {
        return DEFAULT_COUPONS;
    }
}

function saveCoupons(coupons) {
    localStorage.setItem('lojao_coupons', JSON.stringify(coupons));
}

function getCoupon(code) {
    return getCoupons().find(c => c.code.toUpperCase() === code.toUpperCase() && c.active);
}

// ===== SETTINGS (Store info, hours, banners) =====
const DEFAULT_SETTINGS = {
    storeName: 'Lojão do Brás Campinas',
    subName: 'MS Shanza Modas',
    cnpj: '00.000.000/0001-00',
    phone1: '(19) 99784-8623',
    phone2: '(19) 99701-8328',
    address1: 'Av. Senador Antônio Lacerda Franco, 168',
    address2: 'Rua Anajé, 130 - Ouro Verde',
    hours: 'Seg à Sáb: 9h às 19h | Dom: 9h às 16h',
    instagram: '@lojaodobrascampinas',
    pixKey: '00.000.000/0001-00',
    pixDiscount: 5,
    freeShippingMin: 199,
    maxInstallments: 10,
    adminUsername: 'admin',
    adminPassword: 'REMOVED-PASSWORD',
    banners: [
        {
            tag: 'COLEÇÃO 2026',
            title: 'Moda para toda a FAMÍLIA',
            subtitle: 'Masculino, Feminino, Infantil e Plus Size com os melhores preços de Campinas!',
            image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1920&q=80',
            buttonText: 'VER FEMININO',
            buttonLink: 'feminino.html'
        },
        {
            tag: 'PLUS SIZE',
            title: 'Tamanhos do P ao PLUS',
            subtitle: 'Conforto e estilo para todos os corpos. Linha completa em Plus Size!',
            image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1920&q=80',
            buttonText: 'CONFIRA AGORA',
            buttonLink: 'plus-size.html'
        },
        {
            tag: 'INFANTIL',
            title: 'Pra criançada arrasar!',
            subtitle: 'As tendências mais fofas para o seu pequeno em Campinas.',
            image: 'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=1920&q=80',
            buttonText: 'VER INFANTIL',
            buttonLink: 'infantil.html'
        }
    ]
};

function getSettings() {
    const stored = localStorage.getItem('lojao_settings');
    if (!stored) {
        saveSettings(DEFAULT_SETTINGS);
        return DEFAULT_SETTINGS;
    }
    try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
    } catch {
        return DEFAULT_SETTINGS;
    }
}

function saveSettings(settings) {
    localStorage.setItem('lojao_settings', JSON.stringify(settings));
}

// ===== WISHLIST =====
function getWishlist() {
    const user = getCurrentUser();
    if (user) return user.wishlist || [];
    return JSON.parse(localStorage.getItem('lojao_wishlist') || '[]');
}

function toggleWishlist(productId) {
    const user = getCurrentUser();
    let list = getWishlist();
    if (list.includes(productId)) {
        list = list.filter(id => id !== productId);
    } else {
        list.push(productId);
    }
    if (user) {
        updateCurrentUser({ wishlist: list });
    } else {
        localStorage.setItem('lojao_wishlist', JSON.stringify(list));
    }
    return list;
}

function isInWishlist(productId) {
    return getWishlist().includes(productId);
}

// ===== STATS (for admin dashboard) =====
function getStats() {
    const products = getAllProducts();
    const orders = getOrders();
    const users = getUsers();

    const totalRevenue = orders
        .filter(o => o.status !== 'cancelled')
        .reduce((sum, o) => sum + (o.total || 0), 0);

    const ordersByStatus = {};
    Object.keys(ORDER_STATUS).forEach(s => {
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
}

// ===== EXPORT/IMPORT (backup) =====
function exportData() {
    return {
        products: getAllProducts(),
        orders: getOrders(),
        users: getUsers(),
        coupons: getCoupons(),
        settings: getSettings(),
        exportedAt: new Date().toISOString()
    };
}

function importData(data) {
    if (data.products) saveAllProducts(data.products);
    if (data.orders) saveOrders(data.orders);
    if (data.users) saveUsers(data.users);
    if (data.coupons) saveCoupons(data.coupons);
    if (data.settings) saveSettings(data.settings);
    return true;
}

function resetAllData() {
    ['lojao_products', 'lojao_orders', 'lojao_users', 'lojao_coupons',
     'lojao_settings', 'lojao_cart', 'lojao_wishlist', 'lojao_current_user',
     'lojao_admin_session'].forEach(key => localStorage.removeItem(key));
}
