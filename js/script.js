/* ============================================
   LOJÃO DO BRÁS CAMPINAS - Main Script
   ============================================ */

// ===== Cart Storage =====
function getCart() {
    return JSON.parse(localStorage.getItem('lojao_cart') || '[]');
}

function saveCart(cart) {
    localStorage.setItem('lojao_cart', JSON.stringify(cart));
    updateCartCount();
}

function updateCartCount() {
    const cart = getCart();
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll('.cart-count').forEach(el => {
        el.textContent = totalItems;
    });
}

function addToCart(productId, size = null, quantity = 1) {
    const product = getProductById(productId);
    if (!product) return;

    const cart = getCart();
    const sizeKey = size || (product.sizes ? product.sizes[0] : 'Único');
    const existingIndex = cart.findIndex(item =>
        item.id === productId && item.size === sizeKey
    );

    if (existingIndex > -1) {
        cart[existingIndex].quantity += quantity;
    } else {
        cart.push({
            id: productId,
            name: product.name,
            price: product.price,
            image: product.image,
            size: sizeKey,
            quantity: quantity
        });
    }

    saveCart(cart);
    showToast(`<i class="fas fa-check-circle"></i> Produto adicionado à sacola!`);
}

function removeFromCart(productId, size) {
    let cart = getCart();
    cart = cart.filter(item => !(item.id === productId && item.size === size));
    saveCart(cart);
    if (typeof renderCart === 'function') renderCart();
}

function updateQuantity(productId, size, newQty) {
    const cart = getCart();
    const item = cart.find(i => i.id === productId && i.size === size);
    if (item) {
        if (newQty <= 0) {
            removeFromCart(productId, size);
        } else {
            item.quantity = newQty;
            saveCart(cart);
            if (typeof renderCart === 'function') renderCart();
        }
    }
}

// ===== Toast =====
function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = message;
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 2800);
}

// ===== Product Card Renderer =====
function renderProductCard(product) {
    const discount = product.oldPrice ? calculateDiscount(product.price, product.oldPrice) : 0;
    const stars = '★'.repeat(Math.floor(product.rating)) + '☆'.repeat(5 - Math.floor(product.rating));

    return `
        <div class="product-card" data-id="${product.id}">
            <div class="product-image">
                ${product.badge ? `<span class="product-badge ${product.badge === 'NOVO' ? 'new' : 'sale'}">${escapeHtml(product.badge)}</span>` : ''}
                ${discount > 0 ? `<span class="product-badge sale" style="top: ${product.badge ? '40px' : '10px'}">-${discount}%</span>` : ''}
                <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
                <div class="product-actions">
                    <button class="product-action-btn quick-view" data-id="${product.id}" title="Ver rápido">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="product-action-btn favorite-btn" title="Favoritar">
                        <i class="far fa-heart"></i>
                    </button>
                </div>
            </div>
            <div class="product-info">
                <span class="product-category">${product.subcategory.toUpperCase()}</span>
                <h3 class="product-name">${escapeHtml(product.name)}</h3>
                <div class="product-rating">
                    <span class="stars">${stars}</span>
                    <span class="count">(${product.reviews})</span>
                </div>
                <div class="product-price">
                    ${product.oldPrice ? `<span class="price-old">${formatBRL(product.oldPrice)}</span>` : ''}
                    <span class="price-new">${formatBRL(product.price)}</span>
                    <span class="price-installments">ou <strong>${product.installments}</strong></span>
                </div>
                <button class="add-cart-btn quick-add" data-id="${product.id}">
                    <i class="fas fa-shopping-bag"></i> ADICIONAR
                </button>
            </div>
        </div>
    `;
}

function renderProducts(products, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = products.map(renderProductCard).join('');
    bindProductEvents();
}

// ===== Bind Events =====
function bindProductEvents() {
    document.querySelectorAll('.quick-add').forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            addToCart(parseInt(btn.dataset.id));
        };
    });

    document.querySelectorAll('.quick-view').forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            openQuickView(parseInt(btn.dataset.id));
        };
    });

    document.querySelectorAll('.favorite-btn').forEach(btn => {
        const card = btn.closest('.product-card');
        const productId = parseInt(card?.dataset.id);
        if (productId && typeof isInWishlist === 'function' && isInWishlist(productId)) {
            const icon = btn.querySelector('i');
            icon.classList.remove('far');
            icon.classList.add('fas');
            icon.style.color = '#E11D48';
        }
        btn.onclick = (e) => {
            e.stopPropagation();
            const icon = btn.querySelector('i');
            if (typeof toggleWishlist === 'function' && productId) {
                toggleWishlist(productId);
                const inList = isInWishlist(productId);
                icon.classList.toggle('far', !inList);
                icon.classList.toggle('fas', inList);
                icon.style.color = inList ? '#E11D48' : '';
                showToast(inList
                    ? '<i class="fas fa-heart"></i> Adicionado aos favoritos!'
                    : '<i class="far fa-heart"></i> Removido dos favoritos');
            }
        };
    });

    document.querySelectorAll('.product-card').forEach(card => {
        card.onclick = (e) => {
            if (!e.target.closest('button')) {
                openQuickView(parseInt(card.dataset.id));
            }
        };
    });
}

// ===== Quick View Modal =====
function openQuickView(productId) {
    const product = getProductById(productId);
    if (!product) return;

    const modal = document.getElementById('quick-view-modal');
    const body = document.getElementById('modal-body');
    const discount = product.oldPrice ? calculateDiscount(product.price, product.oldPrice) : 0;

    body.innerHTML = `
        <div class="qv-grid">
            <div class="qv-image">
                <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
            </div>
            <div class="qv-info">
                <span class="product-category">${product.subcategory.toUpperCase()}</span>
                <h2>${escapeHtml(product.name)}</h2>
                <div class="product-rating">
                    <span class="stars">${'★'.repeat(Math.floor(product.rating))}</span>
                    <span class="count">${product.rating} (${product.reviews} avaliações)</span>
                </div>
                <div class="qv-price">
                    ${product.oldPrice ? `<span class="old">De: ${formatBRL(product.oldPrice)}</span>` : ''}
                    Por: ${formatBRL(product.price)}
                    ${discount > 0 ? `<span style="background:#E11D48;color:#fff;padding:4px 10px;border-radius:4px;font-size:14px;margin-left:10px;">-${discount}%</span>` : ''}
                    <p style="font-size:13px;font-weight:400;color:#16a34a;margin-top:6px;">
                        <i class="fab fa-pix"></i> ${formatBRL(product.price * 0.95)} no PIX (5% OFF)
                    </p>
                    <p style="font-size:13px;font-weight:400;color:#666;margin-top:4px;">
                        ou <strong>${product.installments}</strong>
                    </p>
                </div>
                <div class="qv-sizes">
                    <h4>Selecione o tamanho:</h4>
                    <div class="size-options">
                        ${product.sizes.map(s => `<button class="size-option" data-size="${s}">${s}</button>`).join('')}
                    </div>
                </div>
                <div class="qv-sizes">
                    <h4>Cores disponíveis:</h4>
                    <div class="size-options">
                        ${product.colors.map(c => `<button class="size-option">${c}</button>`).join('')}
                    </div>
                </div>
                <div class="qv-actions">
                    <button class="btn btn-primary" id="qv-add-cart">
                        <i class="fas fa-shopping-bag"></i> ADICIONAR À SACOLA
                    </button>
                    <a href="https://wa.me/5519997848623?text=Ol%C3%A1!%20Tenho%20interesse%20no%20produto:%20${encodeURIComponent(product.name)}" target="_blank" class="btn btn-whatsapp">
                        <i class="fab fa-whatsapp"></i> WHATSAPP
                    </a>
                </div>
                <div style="margin-top:24px;padding:16px;background:#f8f8f8;border-radius:8px;font-size:13px;">
                    <p><i class="fas fa-truck" style="color:#FFD500;"></i> <strong>Frete grátis</strong> para Campinas em compras acima de R$ 199,00</p>
                    <p style="margin-top:6px;"><i class="fas fa-rotate-left" style="color:#FFD500;"></i> <strong>Troca garantida</strong> em até 30 dias</p>
                    <p style="margin-top:6px;"><i class="fas fa-shield-halved" style="color:#FFD500;"></i> <strong>Compra 100% segura</strong></p>
                </div>
            </div>
        </div>
    `;

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    let selectedSize = product.sizes[0];
    body.querySelectorAll('.qv-sizes:first-of-type .size-option').forEach((btn, i) => {
        if (i === 0) btn.classList.add('selected');
        btn.onclick = () => {
            body.querySelectorAll('.qv-sizes:first-of-type .size-option').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            selectedSize = btn.dataset.size;
        };
    });

    body.querySelectorAll('.qv-sizes:last-of-type .size-option').forEach((btn, i) => {
        if (i === 0) btn.classList.add('selected');
        btn.onclick = () => {
            body.querySelectorAll('.qv-sizes:last-of-type .size-option').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        };
    });

    document.getElementById('qv-add-cart').onclick = () => {
        addToCart(productId, selectedSize);
        closeModal();
    };
}

function closeModal() {
    const modal = document.getElementById('quick-view-modal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// ===== Hero Slider =====
let currentSlide = 0;
let slideInterval;

function initSlider() {
    const slides = document.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.slider-dots .dot');
    if (slides.length === 0) return;

    function goToSlide(index) {
        slides.forEach(s => s.classList.remove('active'));
        dots.forEach(d => d.classList.remove('active'));
        slides[index].classList.add('active');
        if (dots[index]) dots[index].classList.add('active');
        currentSlide = index;
    }

    function nextSlide() {
        goToSlide((currentSlide + 1) % slides.length);
    }

    function prevSlide() {
        goToSlide((currentSlide - 1 + slides.length) % slides.length);
    }

    document.querySelector('.slider-next')?.addEventListener('click', () => {
        nextSlide();
        resetInterval();
    });

    document.querySelector('.slider-prev')?.addEventListener('click', () => {
        prevSlide();
        resetInterval();
    });

    dots.forEach((dot, i) => {
        dot.addEventListener('click', () => {
            goToSlide(i);
            resetInterval();
        });
    });

    function resetInterval() {
        clearInterval(slideInterval);
        slideInterval = setInterval(nextSlide, 5000);
    }

    slideInterval = setInterval(nextSlide, 5000);
}

// ===== Search =====
function initSearch() {
    const searchInput = document.querySelector('.search-bar input');
    const searchBtn = document.querySelector('.search-bar button');
    if (!searchInput) return;

    function doSearch() {
        const query = searchInput.value.trim().toLowerCase();
        if (!query) return;

        const matches = PRODUCTS.filter(p =>
            p.name.toLowerCase().includes(query) ||
            p.category.toLowerCase().includes(query) ||
            p.subcategory.toLowerCase().includes(query)
        );

        if (matches.length === 0) {
            showToast('<i class="fas fa-search"></i> Nenhum produto encontrado', 'error');
            return;
        }

        sessionStorage.setItem('search_results', JSON.stringify(matches));
        sessionStorage.setItem('search_query', query);
        window.location.href = 'busca.html';
    }

    searchBtn?.addEventListener('click', doSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') doSearch();
    });
}

// ===== Newsletter =====
function initNewsletter() {
    const form = document.getElementById('newsletter-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        showToast('<i class="fas fa-gift"></i> Cupom enviado para seu e-mail! Use BRAS10');
        form.reset();
    });
}

// ===== Modal Close =====
function initModal() {
    const modal = document.getElementById('quick-view-modal');
    if (!modal) return;

    document.querySelector('.modal-close')?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });
}

// ===== User Account Header =====
function initAccountBtn() {
    const btn = document.getElementById('user-account');
    if (!btn) return;
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    if (user) {
        btn.href = 'minha-conta.html';
        const small = btn.querySelector('small');
        const strong = btn.querySelector('strong');
        if (small) small.textContent = 'Olá, ' + (user.name?.split(' ')[0] || 'cliente');
        if (strong) strong.textContent = 'Minha Conta';
    } else {
        btn.href = 'login.html';
    }
}

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', async () => {
    // Bootstrap database from Supabase first
    if (typeof DB !== 'undefined') {
        await DB.bootstrap();
    }

    updateCartCount();
    initSlider();
    initSearch();
    initNewsletter();
    initModal();
    initAccountBtn();

    // Render featured products on home
    if (document.getElementById('featured-products')) {
        renderProducts(getFeaturedProducts(), 'featured-products');
    }
    if (document.getElementById('bestsellers-products')) {
        renderProducts(getBestsellers(), 'bestsellers-products');
    }

    // Notify other scripts that DB is ready
    document.dispatchEvent(new Event('db-ready'));
});
