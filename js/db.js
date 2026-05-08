/* ============================================
   DATABASE LAYER (Supabase + cache)
   - Bootstraps from Supabase on page load
   - Sync getters read from cache
   - Async setters write to Supabase + update cache
   ============================================ */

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
                const [products, coupons, settings, orders, users] = await Promise.all([
                    this._fetchProducts(),
                    this._fetchCoupons(),
                    this._fetchSettings(),
                    this._fetchOrders(),
                    this._fetchUsers()
                ]);
                this.cache.products = products;
                this.cache.coupons = coupons;
                this.cache.settings = settings;
                this.cache.orders = orders;
                this.cache.users = users;
                this.ready = true;
            } catch (err) {
                console.error('DB bootstrap failed:', err);
                this.ready = true; // mark ready anyway so app doesn't hang
            }
        })();
        return this.bootstrapPromise;
    },

    // ----- PRODUCTS -----
    async _fetchProducts() {
        const { data, error } = await supabaseClient
            .from('products')
            .select('*')
            .order('id', { ascending: true });
        if (error) { console.error(error); return []; }
        return (data || []).map(this._normalizeProduct);
    },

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
        const payload = this._serializeProduct(product);
        const { data, error } = await supabaseClient
            .from('products')
            .insert(payload)
            .select()
            .single();
        if (error) throw error;
        const normalized = this._normalizeProduct(data);
        this.cache.products.push(normalized);
        return normalized;
    },

    async updateProduct(id, product) {
        const payload = this._serializeProduct(product);
        payload.updated_at = new Date().toISOString();
        const { data, error } = await supabaseClient
            .from('products')
            .update(payload)
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        const normalized = this._normalizeProduct(data);
        const idx = this.cache.products.findIndex(p => p.id === id);
        if (idx > -1) this.cache.products[idx] = normalized;
        return normalized;
    },

    async deleteProduct(id) {
        const { error } = await supabaseClient
            .from('products')
            .delete()
            .eq('id', id);
        if (error) throw error;
        this.cache.products = this.cache.products.filter(p => p.id !== id);
    },

    async decrementStock(items) {
        // items: [{ id, quantity }]
        for (const item of items) {
            const product = this.cache.products.find(p => p.id === item.id);
            if (!product) continue;
            const newStock = Math.max(0, (product.stock || 0) - item.quantity);
            try {
                await supabaseClient
                    .from('products')
                    .update({ stock: newStock })
                    .eq('id', item.id);
                product.stock = newStock;
            } catch (e) {
                console.error('Stock decrement failed for', item.id, e);
            }
        }
    },

    // ----- ORDERS -----
    async _fetchOrders() {
        const { data, error } = await supabaseClient
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) { console.error(error); return []; }
        return (data || []).map(o => ({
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
        }));
    },

    async createOrder(orderData) {
        const id = 'BRAS' + Date.now().toString().slice(-8);
        const payload = {
            id,
            customer: orderData.customer,
            items: orderData.items,
            subtotal: orderData.subtotal,
            discount: orderData.discount || 0,
            shipping: orderData.shipping || 0,
            total: orderData.total,
            payment_method: orderData.paymentMethod,
            coupon: orderData.coupon || null,
            status: 'pending'
        };
        const { data, error } = await supabaseClient
            .from('orders')
            .insert(payload)
            .select()
            .single();
        if (error) throw error;
        const order = {
            id: data.id,
            customer: data.customer,
            items: data.items,
            subtotal: parseFloat(data.subtotal),
            discount: parseFloat(data.discount),
            shipping: parseFloat(data.shipping),
            total: parseFloat(data.total),
            paymentMethod: data.payment_method,
            coupon: data.coupon,
            status: data.status,
            date: data.created_at
        };
        this.cache.orders.unshift(order);
        return order;
    },

    async updateOrderStatus(orderId, status) {
        const { error } = await supabaseClient
            .from('orders')
            .update({ status, updated_at: new Date().toISOString() })
            .eq('id', orderId);
        if (error) throw error;
        const o = this.cache.orders.find(x => x.id === orderId);
        if (o) {
            o.status = status;
            o.updatedAt = new Date().toISOString();
        }
    },

    async deleteOrder(orderId) {
        const { error } = await supabaseClient
            .from('orders')
            .delete()
            .eq('id', orderId);
        if (error) throw error;
        this.cache.orders = this.cache.orders.filter(o => o.id !== orderId);
    },

    // ----- USERS -----
    async _fetchUsers() {
        const { data, error } = await supabaseClient
            .from('users')
            .select('*')
            .order('id', { ascending: false });
        if (error) { console.error(error); return []; }
        return (data || []).map(u => ({
            id: u.id,
            name: u.name,
            email: u.email,
            phone: u.phone,
            cpf: u.cpf,
            password: u.password,
            birthdate: u.birthdate,
            gender: u.gender,
            addresses: u.addresses || [],
            wishlist: u.wishlist || [],
            registeredAt: u.created_at
        }));
    },

    async registerUser(userData) {
        // Check duplicate email
        const { data: existing } = await supabaseClient
            .from('users')
            .select('id')
            .eq('email', userData.email)
            .maybeSingle();
        if (existing) {
            return { success: false, message: 'E-mail já cadastrado' };
        }
        const payload = {
            name: userData.name,
            email: userData.email,
            phone: userData.phone || null,
            cpf: userData.cpf || null,
            password: userData.password,
            addresses: [],
            wishlist: []
        };
        const { data, error } = await supabaseClient
            .from('users')
            .insert(payload)
            .select()
            .single();
        if (error) return { success: false, message: error.message };
        const user = {
            id: data.id,
            name: data.name,
            email: data.email,
            phone: data.phone,
            cpf: data.cpf,
            password: data.password,
            addresses: [],
            wishlist: [],
            registeredAt: data.created_at
        };
        this.cache.users.unshift(user);
        return { success: true, user };
    },

    async loginUser(email, password) {
        const { data, error } = await supabaseClient
            .from('users')
            .select('*')
            .eq('email', email)
            .eq('password', password)
            .maybeSingle();
        if (error || !data) return { success: false, message: 'E-mail ou senha incorretos' };
        const user = {
            id: data.id,
            name: data.name,
            email: data.email,
            phone: data.phone,
            cpf: data.cpf,
            password: data.password,
            birthdate: data.birthdate,
            gender: data.gender,
            addresses: data.addresses || [],
            wishlist: data.wishlist || [],
            registeredAt: data.created_at
        };
        return { success: true, user };
    },

    async updateUser(userId, updates) {
        const dbUpdates = {};
        if ('name' in updates) dbUpdates.name = updates.name;
        if ('phone' in updates) dbUpdates.phone = updates.phone;
        if ('cpf' in updates) dbUpdates.cpf = updates.cpf;
        if ('birthdate' in updates) dbUpdates.birthdate = updates.birthdate || null;
        if ('gender' in updates) dbUpdates.gender = updates.gender;
        if ('password' in updates) dbUpdates.password = updates.password;
        if ('addresses' in updates) dbUpdates.addresses = updates.addresses;
        if ('wishlist' in updates) dbUpdates.wishlist = updates.wishlist;
        const { data, error } = await supabaseClient
            .from('users')
            .update(dbUpdates)
            .eq('id', userId)
            .select()
            .single();
        if (error) throw error;
        const idx = this.cache.users.findIndex(u => u.id === userId);
        const user = {
            id: data.id, name: data.name, email: data.email, phone: data.phone,
            cpf: data.cpf, password: data.password, birthdate: data.birthdate,
            gender: data.gender, addresses: data.addresses || [], wishlist: data.wishlist || [],
            registeredAt: data.created_at
        };
        if (idx > -1) this.cache.users[idx] = user;
        return user;
    },

    // ----- COUPONS -----
    async _fetchCoupons() {
        const { data, error } = await supabaseClient
            .from('coupons')
            .select('*');
        if (error) { console.error(error); return []; }
        return (data || []).map(c => ({
            code: c.code,
            label: c.label,
            type: c.type,
            discount: parseFloat(c.discount),
            minValue: parseFloat(c.min_value),
            freeShipping: !!c.free_shipping,
            active: !!c.active
        }));
    },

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
        const { data, error } = await supabaseClient
            .from('coupons')
            .upsert(payload)
            .select()
            .single();
        if (error) throw error;
        const c = {
            code: data.code, label: data.label, type: data.type,
            discount: parseFloat(data.discount), minValue: parseFloat(data.min_value),
            freeShipping: !!data.free_shipping, active: !!data.active
        };
        const idx = this.cache.coupons.findIndex(x => x.code === c.code);
        if (idx > -1) this.cache.coupons[idx] = c;
        else this.cache.coupons.push(c);
        return c;
    },

    async deleteCoupon(code) {
        const { error } = await supabaseClient
            .from('coupons')
            .delete()
            .eq('code', code);
        if (error) throw error;
        this.cache.coupons = this.cache.coupons.filter(c => c.code !== code);
    },

    // ----- SETTINGS -----
    async _fetchSettings() {
        const { data, error } = await supabaseClient
            .from('settings')
            .select('data')
            .eq('id', 1)
            .maybeSingle();
        if (error || !data) {
            console.error('Settings fetch error:', error);
            return null;
        }
        return data.data;
    },

    async saveSettings(settings) {
        const { error } = await supabaseClient
            .from('settings')
            .upsert({ id: 1, data: settings, updated_at: new Date().toISOString() });
        if (error) throw error;
        this.cache.settings = settings;
    },

    // ----- IMAGE UPLOAD -----
    async uploadImage(file) {
        const ext = file.name.split('.').pop().toLowerCase();
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { data, error } = await supabaseClient.storage
            .from('product-images')
            .upload(fileName, file, { cacheControl: '3600', upsert: false });
        if (error) throw error;
        const { data: { publicUrl } } = supabaseClient.storage
            .from('product-images')
            .getPublicUrl(fileName);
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
