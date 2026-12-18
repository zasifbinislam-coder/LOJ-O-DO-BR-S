/* ============================================
   ADMIN DASHBOARD LOGIC
   ============================================ */

// Auth check
if (!isAdminLoggedIn()) {
    window.location.href = 'admin.html';
}

// Wait for DB to be ready
async function adminInit() {
    if (typeof DB !== 'undefined') {
        await DB.bootstrap();
    }
    renderDashboard();
}

// ===== Navigation =====
let currentSection = 'dashboard';

function switchSection(section) {
    document.querySelectorAll('.content-section').forEach(s => s.style.display = 'none');
    document.getElementById(`section-${section}`).style.display = 'block';
    document.querySelectorAll('.admin-nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.section === section);
    });
    currentSection = section;
    const titles = {
        dashboard: 'DASHBOARD',
        products: 'PRODUTOS',
        orders: 'PEDIDOS',
        customers: 'CLIENTES',
        coupons: 'CUPONS',
        banners: 'BANNERS',
        settings: 'CONFIGURAÇÕES',
        backup: 'BACKUP'
    };
    document.getElementById('page-title').textContent = titles[section] || section.toUpperCase();
    document.getElementById('breadcrumb').textContent = titles[section] || section;

    // Render content
    if (section === 'dashboard') renderDashboard();
    else if (section === 'products') renderProductsTable();
    else if (section === 'orders') renderOrdersTable();
    else if (section === 'customers') renderCustomersTable();
    else if (section === 'coupons') renderCouponsTable();
    else if (section === 'banners') renderBanners();
    else if (section === 'settings') loadSettings();
}

document.querySelectorAll('.admin-nav-item[data-section]').forEach(item => {
    item.addEventListener('click', () => switchSection(item.dataset.section));
});

document.querySelectorAll('[data-section]').forEach(el => {
    if (!el.classList.contains('admin-nav-item')) {
        el.addEventListener('click', () => switchSection(el.dataset.section));
    }
});

// Mobile sidebar toggle (with backdrop)
function toggleSidebar(forceState) {
    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const willOpen = forceState !== undefined ? forceState : !sidebar.classList.contains('open');
    sidebar.classList.toggle('open', willOpen);
    if (backdrop) backdrop.classList.toggle('active', willOpen);
    document.body.style.overflow = willOpen ? 'hidden' : '';
}

// Inject backdrop overlay (clicking it closes the sidebar)
(function injectBackdrop() {
    if (document.getElementById('sidebar-backdrop')) return;
    const style = document.createElement('style');
    style.textContent = `
        #sidebar-backdrop {
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.5);
            z-index: 150;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.2s ease, visibility 0.2s;
        }
        #sidebar-backdrop.active {
            opacity: 1;
            visibility: visible;
        }
    `;
    document.head.appendChild(style);
    const backdrop = document.createElement('div');
    backdrop.id = 'sidebar-backdrop';
    backdrop.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSidebar(false);
    });
    document.body.appendChild(backdrop);
})();

document.getElementById('mobile-toggle')?.addEventListener('click', () => toggleSidebar());

// Close sidebar when any nav item is clicked (mobile)
document.querySelectorAll('.admin-nav-item').forEach(item => {
    item.addEventListener('click', () => {
        if (window.innerWidth <= 768) toggleSidebar(false);
    });
});

// Logout
document.getElementById('logout-btn').addEventListener('click', () => {
    if (confirm('Tem certeza que deseja sair?')) {
        adminLogout();
        window.location.href = 'admin.html';
    }
});

// Current date
document.getElementById('current-date').textContent = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
});

// ===== DASHBOARD =====
function renderDashboard() {
    const stats = getStats();
    document.getElementById('stat-products').textContent = stats.totalProducts;
    document.getElementById('stat-revenue').textContent = formatBRL(stats.totalRevenue);
    document.getElementById('stat-orders').textContent = stats.totalOrders;
    document.getElementById('stat-users').textContent = stats.totalUsers;

    const pending = stats.pendingOrders || 0;
    document.getElementById('stat-pending-trend').innerHTML = pending > 0
        ? `<i class="fas fa-arrow-up"></i> ${pending} aguardando pagamento`
        : '';

    // Recent orders
    const orders = getOrders().slice(0, 5);
    const recentDiv = document.getElementById('recent-orders-table');
    if (orders.length === 0) {
        recentDiv.innerHTML = '<p style="color:#999; padding:20px; text-align:center;"><i class="fas fa-inbox"></i> Nenhum pedido ainda</p>';
    } else {
        recentDiv.innerHTML = `
            <table class="admin-table">
                <thead><tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                    ${orders.map(o => {
                        const status = ORDER_STATUS[o.status] || ORDER_STATUS.pending;
                        return `<tr>
                            <td><strong>#${o.id}</strong></td>
                            <td>${escapeHtml(o.customer?.name || 'Anônimo')}</td>
                            <td>${formatBRL(o.total || 0)}</td>
                            <td><span class="status-badge" style="background:${status.color}20; color:${status.color};"><i class="fas fa-${status.icon}"></i> ${status.label}</span></td>
                        </tr>`;
                    }).join('')}
                </tbody>
            </table>
        `;
    }

    // Low stock
    const lowStockDiv = document.getElementById('low-stock-list');
    if (stats.lowStockItems.length === 0) {
        lowStockDiv.innerHTML = '<p style="color:#16a34a; padding:20px; text-align:center;"><i class="fas fa-check-circle"></i> Tudo em dia!</p>';
    } else {
        lowStockDiv.innerHTML = stats.lowStockItems.slice(0, 6).map(p => `
            <div style="display:flex; gap:10px; padding:10px 0; border-bottom:1px solid #f0f0f0; align-items:center;">
                <img src="${p.image}" style="width:40px;height:40px;object-fit:cover;border-radius:4px;">
                <div style="flex:1;font-size:13px;">
                    <div style="font-weight:600;">${escapeHtml(p.name)}</div>
                    <small style="color:#dc2626;font-weight:700;">Apenas ${p.stock || 0} em estoque</small>
                </div>
            </div>
        `).join('');
    }

    // Categories
    const catDiv = document.getElementById('category-stats');
    const catLabels = {
        masculino: 'Masculino', feminino: 'Feminino', infantil: 'Infantil',
        'plus-size': 'Plus Size', acessorios: 'Acessórios', calcados: 'Calçados', lingerie: 'Lingerie'
    };
    catDiv.innerHTML = Object.entries(stats.productsByCategory).map(([cat, count]) => `
        <div style="background:#fafafa; padding:16px; border-radius:8px; text-align:center;">
            <div style="font-size:11px; color:#666; text-transform:uppercase; letter-spacing:1px;">${catLabels[cat] || cat}</div>
            <div style="font-size:24px; font-weight:800; margin-top:4px;">${count}</div>
        </div>
    `).join('');
}

// ===== PRODUCTS =====
function renderProductsTable() {
    const search = document.getElementById('product-search')?.value.toLowerCase() || '';
    const categoryFilter = document.getElementById('filter-category')?.value || '';
    let products = getAllProducts();
    if (search) {
        products = products.filter(p =>
            p.name.toLowerCase().includes(search) ||
            p.subcategory.toLowerCase().includes(search)
        );
    }
    if (categoryFilter) {
        products = products.filter(p => p.category === categoryFilter);
    }

    const tbody = document.getElementById('products-tbody');
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#999;">Nenhum produto encontrado</td></tr>';
        return;
    }

    tbody.innerHTML = products.map(p => {
        const stock = p.stock || 0;
        const stockClass = stock > 20 ? 'high' : stock > 10 ? 'med' : 'low';
        return `
            <tr>
                <td><img src="${escapeHtml(p.image)}" class="product-thumb" alt="${escapeHtml(p.name)}"></td>
                <td>
                    <strong>${escapeHtml(p.name)}</strong>
                    <div style="font-size:11px; color:#999;">ID: ${p.id} • ${p.subcategory}</div>
                </td>
                <td><span style="text-transform:capitalize;">${p.category}</span></td>
                <td>
                    <strong>${formatBRL(p.price)}</strong>
                    ${p.oldPrice ? `<div style="font-size:11px; text-decoration:line-through; color:#999;">${formatBRL(p.oldPrice)}</div>` : ''}
                </td>
                <td><span class="stock-badge ${stockClass}">${stock} un</span></td>
                <td>
                    ${p.featured ? '<span class="status-badge" style="background:#fef3c7;color:#d97706;"><i class="fas fa-star"></i> Destaque</span>' : ''}
                    ${p.bestseller ? '<span class="status-badge" style="background:#dcfce7;color:#16a34a;"><i class="fas fa-fire"></i> Top</span>' : ''}
                </td>
                <td class="actions-cell">
                    <button class="icon-btn edit" onclick="editProduct(${p.id})" title="Editar"><i class="fas fa-pen"></i></button>
                    <button class="icon-btn delete" onclick="deleteProduct(${p.id})" title="Excluir"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('');
}

document.getElementById('product-search')?.addEventListener('input', renderProductsTable);
document.getElementById('filter-category')?.addEventListener('change', renderProductsTable);

// ===== Product Modal =====
let editingProductId = null;
let modalSizes = [];
let modalColors = [];

function openProductModal(productId = null) {
    editingProductId = productId;
    const modal = document.getElementById('product-modal');
    const title = document.getElementById('product-modal-title');

    if (productId) {
        const p = getProductById(productId);
        if (!p) return;
        title.innerHTML = '<i class="fas fa-pen"></i> Editar Produto';
        document.getElementById('product-id').value = p.id;
        document.getElementById('p-name').value = p.name;
        document.getElementById('p-category').value = p.category;
        document.getElementById('p-subcategory').value = p.subcategory;
        document.getElementById('p-price').value = p.price;
        document.getElementById('p-old-price').value = p.oldPrice || '';
        document.getElementById('p-stock').value = p.stock || 0;
        document.getElementById('p-badge').value = p.badge || '';
        document.getElementById('p-image').value = p.image;
        document.getElementById('p-featured').checked = !!p.featured;
        document.getElementById('p-bestseller').checked = !!p.bestseller;
        modalSizes = [...(p.sizes || [])];
        modalColors = [...(p.colors || [])];
        previewImage();
    } else {
        title.innerHTML = '<i class="fas fa-plus"></i> Novo Produto';
        document.getElementById('product-form').reset();
        document.getElementById('product-id').value = '';
        modalSizes = [];
        modalColors = [];
        document.getElementById('image-preview').innerHTML = '<span class="placeholder">A imagem aparecerá aqui</span>';
    }
    renderTags('sizes');
    renderTags('colors');
    modal.classList.add('active');
}

function closeProductModal() {
    document.getElementById('product-modal').classList.remove('active');
    editingProductId = null;
}

function previewImage() {
    const url = document.getElementById('p-image').value.trim();
    const preview = document.getElementById('image-preview');
    if (url) {
        preview.innerHTML = `<img src="${url}" onerror="this.parentElement.innerHTML='<span class=placeholder style=color:#dc2626>Erro ao carregar imagem</span>'">`;
    } else {
        preview.innerHTML = '<span class="placeholder">A imagem aparecerá aqui</span>';
    }
}

async function uploadImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
        alert('Imagem muito grande! Use uma imagem com menos de 5MB.');
        return;
    }

    const imgInput = document.getElementById('p-image');
    const preview = document.getElementById('image-preview');
    preview.innerHTML = '<span class="placeholder">⏳ Fazendo upload...</span>';

    try {
        const publicUrl = await DB.uploadImage(file);
        imgInput.value = publicUrl;
        previewImage();
        showAdminToast('Imagem enviada!');
    } catch (err) {
        console.error('Upload error:', err);
        alert('Erro ao enviar imagem: ' + (err.message || err));
        preview.innerHTML = '<span class="placeholder">A imagem aparecerá aqui</span>';
    }
}

function addTag(type) {
    const input = document.getElementById(type === 'sizes' ? 'size-input' : 'color-input');
    const value = input.value.trim();
    if (!value) return;
    const arr = type === 'sizes' ? modalSizes : modalColors;
    value.split(',').map(v => v.trim()).filter(Boolean).forEach(v => {
        if (!arr.includes(v)) arr.push(v);
    });
    input.value = '';
    renderTags(type);
}

function removeTag(type, idx) {
    const arr = type === 'sizes' ? modalSizes : modalColors;
    arr.splice(idx, 1);
    renderTags(type);
}

function renderTags(type) {
    const list = document.getElementById(`${type}-list`);
    const arr = type === 'sizes' ? modalSizes : modalColors;
    list.innerHTML = arr.map((v, i) => `
        <span class="tag-item">${v} <button onclick="removeTag('${type}', ${i})">×</button></span>
    `).join('');
}

document.getElementById('size-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addTag('sizes'); }
});
document.getElementById('color-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addTag('colors'); }
});

async function saveProduct() {
    const name = document.getElementById('p-name').value.trim();
    const category = document.getElementById('p-category').value;
    const subcategory = document.getElementById('p-subcategory').value.trim();
    const price = parseFloat(document.getElementById('p-price').value);
    const oldPrice = parseFloat(document.getElementById('p-old-price').value) || null;
    const stock = parseInt(document.getElementById('p-stock').value) || 0;
    const badge = document.getElementById('p-badge').value || null;
    const image = document.getElementById('p-image').value.trim();

    if (!name || !category || !subcategory || !price || !image) {
        alert('Preencha todos os campos obrigatórios (*)');
        return;
    }

    if (modalSizes.length === 0) modalSizes.push('Único');

    const installments = `${Math.min(10, Math.max(1, Math.floor(price / 10)))}x de ${formatBRL(price / Math.min(10, Math.max(1, Math.floor(price / 10))))} sem juros`;

    const product = {
        name, category, subcategory, price, oldPrice, stock, image, badge,
        sizes: modalSizes,
        colors: modalColors.length > 0 ? modalColors : ['Único'],
        installments,
        rating: editingProductId ? (getProductById(editingProductId)?.rating || 5.0) : 5.0,
        reviews: editingProductId ? (getProductById(editingProductId)?.reviews || 0) : 0,
        featured: document.getElementById('p-featured').checked,
        bestseller: document.getElementById('p-bestseller').checked
    };

    try {
        if (editingProductId) {
            await DB.updateProduct(editingProductId, product);
        } else {
            await DB.addProduct(product);
        }
        closeProductModal();
        renderProductsTable();
        showAdminToast('Produto salvo com sucesso!');
    } catch (err) {
        console.error(err);
        alert('Erro ao salvar produto: ' + (err.message || err));
    }
}

function editProduct(id) {
    openProductModal(id);
}

async function deleteProduct(id) {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return;
    try {
        await DB.deleteProduct(id);
        renderProductsTable();
        showAdminToast('Produto excluído!');
    } catch (err) {
        alert('Erro: ' + (err.message || err));
    }
}

// ===== ORDERS =====
function renderOrdersTable() {
    const filter = document.getElementById('filter-order-status')?.value || '';
    let orders = getOrders();
    if (filter) orders = orders.filter(o => o.status === filter);

    const tbody = document.getElementById('orders-tbody');
    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:30px; color:#999;">Nenhum pedido encontrado</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(o => {
        const status = ORDER_STATUS[o.status] || ORDER_STATUS.pending;
        const date = new Date(o.date).toLocaleDateString('pt-BR');
        const itemCount = (o.items || []).reduce((s, i) => s + i.quantity, 0);
        return `
            <tr>
                <td><strong>#${o.id}</strong></td>
                <td>
                    ${escapeHtml(o.customer?.name || 'Anônimo')}
                    <div style="font-size:11px; color:#999;">${escapeHtml(o.customer?.phone || '')}</div>
                </td>
                <td>${date}</td>
                <td>${itemCount} ${itemCount === 1 ? 'item' : 'itens'}</td>
                <td><strong>${formatBRL(o.total || 0)}</strong></td>
                <td>${o.paymentMethod || '-'}</td>
                <td><span class="status-badge" style="background:${status.color}20; color:${status.color};"><i class="fas fa-${status.icon}"></i> ${status.label}</span></td>
                <td class="actions-cell">
                    <button class="icon-btn view" onclick="viewOrder('${o.id}')" title="Ver Detalhes"><i class="fas fa-eye"></i></button>
                    <button class="icon-btn delete" onclick="removeOrder('${o.id}')" title="Excluir"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('');
}

document.getElementById('filter-order-status')?.addEventListener('change', renderOrdersTable);

function viewOrder(orderId) {
    const order = getOrders().find(o => o.id === orderId);
    if (!order) return;
    const status = ORDER_STATUS[order.status] || ORDER_STATUS.pending;
    const date = new Date(order.date).toLocaleString('pt-BR');

    document.getElementById('order-modal-title').innerHTML = `<i class="fas fa-receipt"></i> Pedido #${order.id}`;
    document.getElementById('order-modal-body').innerHTML = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-bottom:20px;">
            <div>
                <h4 style="margin-bottom:8px;">Cliente</h4>
                <p>${escapeHtml(order.customer?.name || 'Anônimo')}</p>
                <p style="color:#666; font-size:13px;">${escapeHtml(order.customer?.email || '')}</p>
                <p style="color:#666; font-size:13px;">${escapeHtml(order.customer?.phone || '')}</p>
            </div>
            <div>
                <h4 style="margin-bottom:8px;">Pedido</h4>
                <p><strong>Data:</strong> ${date}</p>
                <p><strong>Pagamento:</strong> ${escapeHtml(order.paymentMethod || '-')}</p>
                <p><strong>Status atual:</strong> <span style="color:${status.color};">${status.label}</span></p>
            </div>
        </div>

        <h4 style="margin:20px 0 10px;">Itens do Pedido</h4>
        <table class="admin-table">
            <thead><tr><th>Produto</th><th>Tamanho</th><th>Qtd</th><th>Preço</th></tr></thead>
            <tbody>
                ${(order.items || []).map(i => `
                    <tr>
                        <td><strong>${escapeHtml(i.name)}</strong></td>
                        <td>${i.size}</td>
                        <td>${i.quantity}</td>
                        <td>${formatBRL(i.price * i.quantity)}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>

        <div style="text-align:right; margin-top:16px; padding:16px; background:#f8f8f8; border-radius:8px;">
            <p>Subtotal: <strong>${formatBRL(order.subtotal || 0)}</strong></p>
            ${order.discount ? `<p style="color:#16a34a;">Desconto: <strong>−${formatBRL(order.discount)}</strong></p>` : ''}
            <p>Frete: <strong>${order.shipping === 0 ? 'Grátis' : formatBRL(order.shipping || 0)}</strong></p>
            <h3 style="margin-top:8px;">Total: ${formatBRL(order.total || 0)}</h3>
        </div>

        <h4 style="margin:24px 0 10px;">Atualizar Status do Pedido</h4>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${Object.entries(ORDER_STATUS).map(([key, val]) => `
                <button class="admin-btn admin-btn-small" style="background:${val.color}; color:white;${order.status === key ? 'opacity:1;' : 'opacity:0.6;'}"
                    onclick="changeOrderStatus('${order.id}', '${key}')">
                    <i class="fas fa-${val.icon}"></i> ${val.label}
                </button>
            `).join('')}
        </div>

        <div style="margin-top:20px;">
            <a href="https://wa.me/${(order.customer?.phone || '').replace(/\D/g, '').replace(/^/, '55')}?text=Ol%C3%A1!%20Sobre%20seu%20pedido%20%23${order.id}..." target="_blank" class="admin-btn" style="background:#25D366;color:white;">
                <i class="fab fa-whatsapp"></i> CONTATAR CLIENTE
            </a>
        </div>
    `;
    document.getElementById('order-modal').classList.add('active');
}

function closeOrderModal() {
    document.getElementById('order-modal').classList.remove('active');
}

async function changeOrderStatus(orderId, status) {
    try {
        await updateOrderStatus(orderId, status);
        showAdminToast('Status atualizado!');
        renderOrdersTable();
        viewOrder(orderId);
    } catch (e) {
        alert('Erro: ' + (e.message || e));
    }
}

async function removeOrder(orderId) {
    if (!confirm('Tem certeza que deseja excluir este pedido?')) return;
    try {
        await deleteOrder(orderId);
        renderOrdersTable();
        showAdminToast('Pedido excluído!');
    } catch (e) {
        alert('Erro: ' + (e.message || e));
    }
}

// ===== CUSTOMERS =====
function renderCustomersTable() {
    const users = getUsers();
    const orders = getOrders();
    const tbody = document.getElementById('customers-tbody');
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:30px; color:#999;">Nenhum cliente cadastrado ainda</td></tr>';
        return;
    }
    tbody.innerHTML = users.map(u => {
        const userOrders = orders.filter(o => o.customer?.email === u.email).length;
        const date = new Date(u.registeredAt).toLocaleDateString('pt-BR');
        return `
            <tr>
                <td><strong>${escapeHtml(u.name)}</strong></td>
                <td>${escapeHtml(u.email)}</td>
                <td>${escapeHtml(u.phone || '-')}</td>
                <td>${date}</td>
                <td><span class="status-badge" style="background:#dbeafe;color:#3b82f6;">${userOrders}</span></td>
                <td class="actions-cell">
                    <a href="https://wa.me/${(u.phone || '').replace(/\D/g, '').replace(/^/, '55')}" target="_blank" class="icon-btn view" style="background:#25D366; text-decoration:none;" title="WhatsApp">
                        <i class="fab fa-whatsapp"></i>
                    </a>
                </td>
            </tr>
        `;
    }).join('');
}

// ===== COUPONS =====
let editingCouponCode = null;

function renderCouponsTable() {
    const coupons = getCoupons();
    const tbody = document.getElementById('coupons-tbody');
    if (coupons.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#999;">Nenhum cupom cadastrado</td></tr>';
        return;
    }
    tbody.innerHTML = coupons.map(c => `
        <tr>
            <td><strong style="background:#fffce8; padding:4px 10px; border-radius:4px; font-family:monospace;">${escapeHtml(c.code)}</strong></td>
            <td>${escapeHtml(c.label)}</td>
            <td>${c.type === 'shipping' ? 'Frete Grátis' : 'Percentual'}</td>
            <td>${c.type === 'shipping' ? '-' : (c.discount * 100).toFixed(0) + '%'}</td>
            <td>${c.minValue > 0 ? formatBRL(c.minValue) : '-'}</td>
            <td>
                <span class="status-badge" style="background:${c.active ? '#dcfce7' : '#fee2e2'}; color:${c.active ? '#16a34a' : '#dc2626'};">
                    ${c.active ? 'ATIVO' : 'INATIVO'}
                </span>
            </td>
            <td class="actions-cell">
                <button class="icon-btn edit" onclick="editCoupon('${c.code}')"><i class="fas fa-pen"></i></button>
                <button class="icon-btn delete" onclick="deleteCoupon('${c.code}')"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function openCouponModal(code = null) {
    editingCouponCode = code;
    const modal = document.getElementById('coupon-modal');
    const title = document.getElementById('coupon-modal-title');
    if (code) {
        const c = getCoupons().find(x => x.code === code);
        title.innerHTML = '<i class="fas fa-pen"></i> Editar Cupom';
        document.getElementById('coupon-original-code').value = code;
        document.getElementById('c-code').value = c.code;
        document.getElementById('c-label').value = c.label;
        document.getElementById('c-type').value = c.type || 'percent';
        document.getElementById('c-discount').value = c.type === 'shipping' ? 0 : (c.discount * 100);
        document.getElementById('c-min').value = c.minValue || 0;
        document.getElementById('c-active').checked = c.active;
    } else {
        title.innerHTML = '<i class="fas fa-plus"></i> Novo Cupom';
        document.getElementById('coupon-original-code').value = '';
        document.getElementById('c-code').value = '';
        document.getElementById('c-label').value = '';
        document.getElementById('c-type').value = 'percent';
        document.getElementById('c-discount').value = '10';
        document.getElementById('c-min').value = '0';
        document.getElementById('c-active').checked = true;
    }
    modal.classList.add('active');
}

function closeCouponModal() {
    document.getElementById('coupon-modal').classList.remove('active');
}

async function saveCoupon() {
    const original = document.getElementById('coupon-original-code').value;
    const code = document.getElementById('c-code').value.trim().toUpperCase();
    const label = document.getElementById('c-label').value.trim();
    const type = document.getElementById('c-type').value;
    const discount = parseFloat(document.getElementById('c-discount').value) / 100;
    const minValue = parseFloat(document.getElementById('c-min').value) || 0;
    const active = document.getElementById('c-active').checked;

    if (!code || !label) {
        alert('Preencha código e descrição');
        return;
    }

    const coupon = { code, label, type, discount, minValue, active };
    if (type === 'shipping') {
        coupon.freeShipping = true;
        coupon.discount = 0;
    }

    if (!original && getCoupons().find(c => c.code === code)) {
        alert('Já existe um cupom com este código');
        return;
    }

    try {
        await DB.saveCoupon(coupon, original || null);
        closeCouponModal();
        renderCouponsTable();
        showAdminToast('Cupom salvo!');
    } catch (e) {
        alert('Erro: ' + (e.message || e));
    }
}

function editCoupon(code) {
    openCouponModal(code);
}

async function deleteCoupon(code) {
    if (!confirm('Excluir cupom ' + code + '?')) return;
    try {
        await DB.deleteCoupon(code);
        renderCouponsTable();
        showAdminToast('Cupom excluído!');
    } catch (e) {
        alert('Erro: ' + (e.message || e));
    }
}

// ===== BANNERS =====
function renderBanners() {
    const settings = getSettings();
    const banners = settings.banners || [];
    const div = document.getElementById('banners-list');
    div.innerHTML = banners.map((b, i) => `
        <div style="background:#fafafa; border-radius:8px; padding:16px; margin-bottom:12px;">
            <div style="display:grid; grid-template-columns:120px 1fr auto; gap:16px; align-items:center;">
                <img src="${b.image}" style="width:120px; height:60px; object-fit:cover; border-radius:6px;">
                <div>
                    <div style="font-size:11px; background:#FFD500; padding:2px 8px; border-radius:3px; display:inline-block; font-weight:700;">${b.tag}</div>
                    <h4 style="margin-top:6px;">${escapeHtml(b.title)}</h4>
                    <p style="font-size:13px; color:#666;">${b.subtitle}</p>
                </div>
                <div class="actions-cell">
                    <button class="icon-btn edit" onclick="editBanner(${i})"><i class="fas fa-pen"></i></button>
                    <button class="icon-btn delete" onclick="deleteBanner(${i})"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        </div>
    `).join('') || '<p style="color:#999; padding:20px; text-align:center;">Nenhum banner cadastrado</p>';
}

async function addBanner() {
    const tag = prompt('Tag (Ex: NOVA COLEÇÃO):');
    if (!tag) return;
    const title = prompt('Título principal:');
    if (!title) return;
    const subtitle = prompt('Subtítulo:');
    const image = prompt('URL da imagem:');
    if (!image) return;
    const buttonText = prompt('Texto do botão (Ex: VER AGORA):') || 'VER AGORA';
    const buttonLink = prompt('Link do botão (Ex: feminino.html):') || 'index.html';

    const settings = { ...getSettings() };
    settings.banners = settings.banners || [];
    settings.banners.push({ tag, title, subtitle, image, buttonText, buttonLink });
    try {
        await saveSettings(settings);
        renderBanners();
        showAdminToast('Banner adicionado!');
    } catch (e) { alert('Erro: ' + (e.message || e)); }
}

async function editBanner(idx) {
    const settings = { ...getSettings(), banners: [...(getSettings().banners || [])] };
    const b = settings.banners[idx];
    const tag = prompt('Tag:', b.tag) || b.tag;
    const title = prompt('Título:', b.title) || b.title;
    const subtitle = prompt('Subtítulo:', b.subtitle) || b.subtitle;
    const image = prompt('URL da imagem:', b.image) || b.image;
    const buttonText = prompt('Texto do botão:', b.buttonText) || b.buttonText;
    const buttonLink = prompt('Link do botão:', b.buttonLink) || b.buttonLink;

    settings.banners[idx] = { tag, title, subtitle, image, buttonText, buttonLink };
    try {
        await saveSettings(settings);
        renderBanners();
        showAdminToast('Banner atualizado!');
    } catch (e) { alert('Erro: ' + (e.message || e)); }
}

async function deleteBanner(idx) {
    if (!confirm('Excluir este banner?')) return;
    const settings = { ...getSettings(), banners: [...(getSettings().banners || [])] };
    settings.banners.splice(idx, 1);
    try {
        await saveSettings(settings);
        renderBanners();
        showAdminToast('Banner excluído!');
    } catch (e) { alert('Erro: ' + (e.message || e)); }
}

// ===== SETTINGS =====
function loadSettings() {
    const settings = getSettings();
    const form = document.getElementById('settings-form');
    Object.keys(settings).forEach(key => {
        const input = form.elements[key];
        if (input) input.value = settings[key];
    });
}

document.querySelectorAll('.admin-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
    });
});

document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const settings = { ...getSettings() };
    const formData = new FormData(e.target);
    for (let [key, value] of formData.entries()) {
        if (key === 'pixDiscount' || key === 'freeShippingMin' || key === 'maxInstallments') {
            settings[key] = parseFloat(value) || 0;
        } else {
            settings[key] = value;
        }
    }
    try {
        await saveSettings(settings);
        showAdminToast('Configurações salvas!');
    } catch (err) {
        alert('Erro: ' + (err.message || err));
    }
});

// ===== BACKUP =====
function exportToFile() {
    const data = exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lojao-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showAdminToast('Backup baixado!');
}

function importFromFile() {
    const file = document.getElementById('import-file').files[0];
    if (!file) {
        alert('Selecione um arquivo de backup');
        return;
    }
    if (!confirm('Os dados atuais serão substituídos. Continuar?')) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = JSON.parse(e.target.result);
            await importData(data);
            showAdminToast('Dados restaurados!');
            setTimeout(() => location.reload(), 1000);
        } catch (err) {
            alert('Arquivo de backup inválido: ' + (err.message || err));
        }
    };
    reader.readAsText(file);
}

async function resetData() {
    if (!confirm('ATENÇÃO! Isso vai apagar TODOS os dados. Confirma?')) return;
    if (!confirm('Última confirmação: realmente apagar tudo?')) return;
    try {
        await resetAllData();
        showAdminToast('Dados resetados!');
        setTimeout(() => window.location.href = 'admin.html', 1000);
    } catch (e) {
        alert('Erro: ' + (e.message || e));
    }
}

// ===== Toast =====
function showAdminToast(message, type = 'success') {
    const existing = document.querySelector('.admin-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'admin-toast';
    toast.style.cssText = `
        position:fixed; top:24px; right:24px; z-index:2000;
        background:${type === 'error' ? '#dc2626' : '#16a34a'};
        color:white; padding:14px 20px; border-radius:8px;
        box-shadow:0 4px 16px rgba(0,0,0,0.2); font-weight:600;
        display:flex; align-items:center; gap:8px;
        transform:translateX(400px); transition:transform 0.3s;
    `;
    toast.innerHTML = `<i class="fas fa-${type === 'error' ? 'times-circle' : 'check-circle'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.style.transform = 'translateX(0)', 10);
    setTimeout(() => {
        toast.style.transform = 'translateX(400px)';
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

// Seed default products
async function seedDefaultProducts() {
    if (DB.cache.products.length > 0) {
        if (!confirm(`Já existem ${DB.cache.products.length} produtos. Adicionar mais ${DEFAULT_PRODUCTS.length}?`)) return;
    }
    const btn = event?.target;
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> POPULANDO...'; }
    let success = 0, fail = 0;
    for (const p of DEFAULT_PRODUCTS) {
        try {
            await DB.addProduct(p);
            success++;
        } catch (e) {
            fail++;
            console.error('Seed error:', e);
        }
    }
    showAdminToast(`${success} produtos adicionados! ${fail > 0 ? '(' + fail + ' falharam)' : ''}`);
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-seedling"></i> POPULAR CATÁLOGO INICIAL'; }
    renderProductsTable();
    renderDashboard();
}

// Initialize (waits for DB bootstrap)
adminInit();
