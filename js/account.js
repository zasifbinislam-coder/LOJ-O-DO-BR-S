/* ============================================
   USER ACCOUNT PAGE LOGIC
   ============================================ */

// Auth check
const user = getCurrentUser();
if (!user) {
    window.location.href = 'login.html';
}

// Render user info
document.getElementById('user-name').textContent = user.name;
document.getElementById('user-email').textContent = user.email;
document.getElementById('user-greeting').textContent = user.name.split(' ')[0];
document.getElementById('avatar').textContent = (user.name[0] || 'U').toUpperCase();

// Bootstrap DB
async function accountInit() {
    if (typeof DB !== 'undefined') {
        await DB.bootstrap();
    }
}
accountInit();

// Tab switching
document.querySelectorAll('.account-nav-item[data-tab]').forEach(item => {
    item.addEventListener('click', () => {
        document.querySelectorAll('.account-nav-item').forEach(i => i.classList.remove('active'));
        document.querySelectorAll('.account-section').forEach(s => s.classList.remove('active'));
        item.classList.add('active');
        document.getElementById('section-' + item.dataset.tab).classList.add('active');

        if (item.dataset.tab === 'orders') renderUserOrders();
        else if (item.dataset.tab === 'wishlist') renderWishlist();
        else if (item.dataset.tab === 'addresses') renderAddresses();
    });
});

// Logout
document.getElementById('logout-btn').addEventListener('click', () => {
    if (confirm('Deseja sair da sua conta?')) {
        logoutUser();
        window.location.href = 'index.html';
    }
});

// ===== PROFILE =====
function loadProfile() {
    const u = getCurrentUser();
    const form = document.getElementById('profile-form');
    form.elements['name'].value = u.name || '';
    form.elements['email'].value = u.email || '';
    form.elements['phone'].value = u.phone || '';
    form.elements['cpf'].value = u.cpf || '';
    form.elements['birthdate'].value = u.birthdate || '';
    form.elements['gender'].value = u.gender || '';
}
loadProfile();

document.getElementById('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const updates = {};
    for (let [key, value] of formData.entries()) {
        if (key !== 'email') updates[key] = value;
    }
    try {
        await updateCurrentUser(updates);
        showToast('<i class="fas fa-check-circle"></i> Dados atualizados com sucesso!');
        document.getElementById('user-name').textContent = updates.name;
    } catch (err) {
        showToast('<i class="fas fa-times-circle"></i> Erro ao atualizar', 'error');
    }
});

// ===== ORDERS =====
function renderUserOrders() {
    const u = getCurrentUser();
    const orders = getOrders().filter(o => o.customer?.email === u.email);
    const div = document.getElementById('orders-list');
    if (orders.length === 0) {
        div.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-shopping-bag"></i>
                <h3>Você ainda não fez pedidos</h3>
                <p>Que tal dar uma olhada nos nossos produtos?</p>
                <a href="index.html" class="btn btn-primary" style="margin-top:16px;">COMEÇAR A COMPRAR</a>
            </div>
        `;
        return;
    }
    div.innerHTML = orders.map(o => {
        const status = ORDER_STATUS[o.status] || ORDER_STATUS.pending;
        const date = new Date(o.date).toLocaleDateString('pt-BR');
        return `
            <div class="order-card">
                <div class="order-header">
                    <div>
                        <strong>Pedido #${o.id}</strong>
                        <div style="font-size:12px; color:#666;">${date}</div>
                    </div>
                    <span class="order-status" style="background:${status.color}20; color:${status.color};">
                        <i class="fas fa-${status.icon}"></i> ${status.label}
                    </span>
                </div>
                <div class="order-items">
                    ${(o.items || []).map(i => `
                        <div class="order-item">
                            <img src="${i.image}" alt="${i.name}">
                            <div style="flex:1;">
                                <strong>${i.name}</strong>
                                <div style="color:#666;">Tamanho: ${i.size} • Qtd: ${i.quantity}</div>
                            </div>
                            <div><strong>${formatBRL(i.price * i.quantity)}</strong></div>
                        </div>
                    `).join('')}
                </div>
                <div style="margin-top:12px; padding-top:12px; border-top:1px solid #e0e0e0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <div style="font-size:13px; color:#666;">${o.paymentMethod || ''}</div>
                    <div style="font-weight:800; font-size:18px;">${formatBRL(o.total || 0)}</div>
                </div>
                <a href="https://wa.me/5519997848623?text=Ol%C3%A1!%20Quero%20saber%20sobre%20o%20pedido%20%23${o.id}" target="_blank" style="display:inline-block; margin-top:8px; color:#25D366; font-size:13px; font-weight:700;">
                    <i class="fab fa-whatsapp"></i> Falar com a loja sobre este pedido
                </a>
            </div>
        `;
    }).join('');
}

// ===== WISHLIST =====
function renderWishlist() {
    const wishlist = getWishlist();
    const div = document.getElementById('wishlist-grid');
    if (wishlist.length === 0) {
        div.innerHTML = `
            <div class="empty-state" style="grid-column:1/-1;">
                <i class="fas fa-heart"></i>
                <h3>Sua lista de desejos está vazia</h3>
                <p>Adicione produtos clicando no coração ❤️</p>
                <a href="index.html" class="btn btn-primary" style="margin-top:16px;">EXPLORAR PRODUTOS</a>
            </div>
        `;
        return;
    }
    const products = wishlist.map(id => getProductById(id)).filter(Boolean);
    div.innerHTML = products.map(renderProductCard).join('');
    bindProductEvents();
}

// ===== ADDRESSES =====
function renderAddresses() {
    const u = getCurrentUser();
    const addresses = u.addresses || [];
    const div = document.getElementById('addresses-list');
    if (addresses.length === 0) {
        div.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-map-marker-alt"></i>
                <h3>Nenhum endereço cadastrado</h3>
                <p>Cadastre um endereço para facilitar suas compras.</p>
            </div>
        `;
        return;
    }
    div.innerHTML = addresses.map((a, idx) => `
        <div class="order-card">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
                <div>
                    <strong style="background:#FFD500; padding:2px 8px; border-radius:4px; font-size:12px;">${a.label || 'Endereço'}</strong>
                    <p style="margin-top:8px;">${a.street}, ${a.number}${a.complement ? ', ' + a.complement : ''}</p>
                    <p style="font-size:13px; color:#666;">${a.neighborhood} • ${a.city}/${a.state}</p>
                    <p style="font-size:13px; color:#666;">CEP: ${a.cep}</p>
                </div>
                <div style="display:flex; gap:6px;">
                    <button class="btn-outline-small" onclick="editAddress(${idx})">
                        <i class="fas fa-pen"></i> Editar
                    </button>
                    <button class="btn-outline-small" style="border-color:#dc2626; color:#dc2626;" onclick="deleteAddress(${idx})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

let editingAddrIdx = null;

function openAddressModal(idx = null) {
    editingAddrIdx = idx;
    const modal = document.getElementById('address-modal');
    const form = document.getElementById('address-form');
    form.reset();
    document.getElementById('addr-state').value = 'SP';
    document.getElementById('addr-city').value = 'Campinas';
    if (idx !== null) {
        const u = getCurrentUser();
        const a = u.addresses[idx];
        document.getElementById('addr-idx').value = idx;
        document.getElementById('addr-cep').value = a.cep || '';
        document.getElementById('addr-label').value = a.label || '';
        document.getElementById('addr-street').value = a.street || '';
        document.getElementById('addr-number').value = a.number || '';
        document.getElementById('addr-complement').value = a.complement || '';
        document.getElementById('addr-neighborhood').value = a.neighborhood || '';
        document.getElementById('addr-city').value = a.city || 'Campinas';
        document.getElementById('addr-state').value = a.state || 'SP';
    }
    modal.classList.add('active');
}

function closeAddressModal() {
    document.getElementById('address-modal').classList.remove('active');
    editingAddrIdx = null;
}

document.getElementById('address-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const address = {
        cep: document.getElementById('addr-cep').value,
        label: document.getElementById('addr-label').value || 'Endereço',
        street: document.getElementById('addr-street').value,
        number: document.getElementById('addr-number').value,
        complement: document.getElementById('addr-complement').value,
        neighborhood: document.getElementById('addr-neighborhood').value,
        city: document.getElementById('addr-city').value,
        state: document.getElementById('addr-state').value
    };
    const u = getCurrentUser();
    const addresses = u.addresses || [];
    if (editingAddrIdx !== null) {
        addresses[editingAddrIdx] = address;
    } else {
        addresses.push(address);
    }
    try {
        await updateCurrentUser({ addresses });
        closeAddressModal();
        renderAddresses();
        showToast('<i class="fas fa-check-circle"></i> Endereço salvo!');
    } catch (err) {
        showToast('<i class="fas fa-times-circle"></i> Erro: ' + (err.message || err), 'error');
    }
});

function editAddress(idx) {
    openAddressModal(idx);
}

async function deleteAddress(idx) {
    if (!confirm('Excluir este endereço?')) return;
    const u = getCurrentUser();
    const addresses = u.addresses || [];
    addresses.splice(idx, 1);
    try {
        await updateCurrentUser({ addresses });
        renderAddresses();
        showToast('<i class="fas fa-check-circle"></i> Endereço removido');
    } catch (err) {
        showToast('<i class="fas fa-times-circle"></i> Erro: ' + (err.message || err), 'error');
    }
}

// CEP autocomplete using ViaCEP API
document.getElementById('addr-cep').addEventListener('input', async (e) => {
    let v = e.target.value.replace(/\D/g, '');
    if (v.length > 8) v = v.slice(0, 8);
    if (v.length > 5) v = v.replace(/(\d{5})(\d{0,3})/, '$1-$2');
    e.target.value = v;
    if (v.replace(/\D/g, '').length === 8) {
        try {
            const res = await fetch(`https://viacep.com.br/ws/${v.replace(/\D/g, '')}/json/`);
            const data = await res.json();
            if (!data.erro) {
                document.getElementById('addr-street').value = data.logradouro || '';
                document.getElementById('addr-neighborhood').value = data.bairro || '';
                document.getElementById('addr-city').value = data.localidade || '';
                document.getElementById('addr-state').value = data.uf || 'SP';
            }
        } catch {}
    }
});

// ===== SECURITY (Password change) =====
document.getElementById('password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const current = document.getElementById('current-password').value;
    const newPass = document.getElementById('new-password').value;
    const confirm = document.getElementById('confirm-password').value;
    const u = getCurrentUser();

    if (current !== u.password) {
        showToast('<i class="fas fa-times-circle"></i> Senha atual incorreta', 'error');
        return;
    }
    if (newPass !== confirm) {
        showToast('<i class="fas fa-times-circle"></i> As senhas não coincidem', 'error');
        return;
    }
    try {
        await updateCurrentUser({ password: newPass });
        e.target.reset();
        showToast('<i class="fas fa-check-circle"></i> Senha alterada com sucesso!');
    } catch (err) {
        showToast('<i class="fas fa-times-circle"></i> Erro: ' + (err.message || err), 'error');
    }
});
