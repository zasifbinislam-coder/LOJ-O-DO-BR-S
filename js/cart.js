/* ============================================
   CART PAGE LOGIC
   Handles cart rendering, checkout, payment
   ============================================ */

let appliedCoupon = null;
const COUPONS = {
    'BRAS10': { discount: 0.10, label: '10% OFF' },
    'PRIMEIRACOMPRA': { discount: 0.15, label: '15% OFF - Primeira Compra' },
    'FRETE': { discount: 0, label: 'Frete Grátis', freeShipping: true }
};

function renderCart() {
    const cart = getCart();
    const layout = document.getElementById('cart-layout');
    if (!layout) return;

    if (cart.length === 0) {
        layout.innerHTML = `
            <div class="cart-items" style="grid-column: 1/-1;">
                <div class="cart-empty">
                    <i class="fas fa-shopping-bag"></i>
                    <h3>Sua sacola está vazia</h3>
                    <p>Que tal dar uma olhada nos nossos produtos?</p>
                    <a href="index.html" class="btn btn-primary"><i class="fas fa-arrow-left"></i> CONTINUAR COMPRANDO</a>
                </div>
            </div>
        `;
        return;
    }

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let shipping = subtotal >= 199 ? 0 : 19.90;
    let discount = 0;

    if (appliedCoupon) {
        const coupon = COUPONS[appliedCoupon];
        if (coupon) {
            if (coupon.freeShipping) shipping = 0;
            discount = subtotal * coupon.discount;
        }
    }

    const total = subtotal - discount + shipping;
    const pixTotal = total * 0.95;

    layout.innerHTML = `
        <div class="cart-items">
            <h3 style="font-family:'Bebas Neue',sans-serif; font-size:24px; margin-bottom:16px;">
                ${cart.length} ${cart.length === 1 ? 'PRODUTO' : 'PRODUTOS'} NA SACOLA
            </h3>
            ${cart.map(item => `
                <div class="cart-item">
                    <img src="${item.image}" alt="${item.name}" class="cart-item-img">
                    <div class="cart-item-info">
                        <h4>${item.name}</h4>
                        <span>Tamanho: <strong>${item.size}</strong></span>
                        <div class="qty-control" style="margin-top:8px; width:fit-content;">
                            <button onclick="updateQuantity(${item.id}, '${item.size}', ${item.quantity - 1})">−</button>
                            <input type="text" value="${item.quantity}" readonly>
                            <button onclick="updateQuantity(${item.id}, '${item.size}', ${item.quantity + 1})">+</button>
                        </div>
                    </div>
                    <div class="cart-item-price">${formatBRL(item.price * item.quantity)}</div>
                    <button class="cart-remove" onclick="removeFromCart(${item.id}, '${item.size}')" title="Remover">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `).join('')}
            <div style="margin-top:20px;">
                <a href="index.html" style="color:#666;font-size:14px;">
                    <i class="fas fa-arrow-left"></i> Continuar comprando
                </a>
            </div>
        </div>

        <div class="cart-summary">
            <h3>RESUMO DO PEDIDO</h3>
            <div class="summary-line">
                <span>Subtotal (${cart.length} ${cart.length === 1 ? 'item' : 'itens'})</span>
                <strong>${formatBRL(subtotal)}</strong>
            </div>
            ${discount > 0 ? `
                <div class="summary-line" style="color:#16a34a;">
                    <span>Desconto (${appliedCoupon})</span>
                    <strong>− ${formatBRL(discount)}</strong>
                </div>
            ` : ''}
            <div class="summary-line">
                <span>Frete ${shipping === 0 ? '<small style="color:#16a34a;">(GRÁTIS!)</small>' : ''}</span>
                <strong>${shipping === 0 ? 'Grátis' : formatBRL(shipping)}</strong>
            </div>

            ${subtotal < 199 ? `
                <div style="background:#fffce8; padding:12px; border-radius:6px; font-size:13px; margin-top:12px; border-left:4px solid #FFD500;">
                    <i class="fas fa-truck" style="color:#000;"></i> Faltam <strong>${formatBRL(199 - subtotal)}</strong> para frete grátis!
                </div>
            ` : ''}

            <div class="coupon-input">
                <input type="text" id="coupon-code" placeholder="Cupom de desconto" value="${appliedCoupon || ''}">
                <button onclick="applyCoupon()">APLICAR</button>
            </div>

            <div class="summary-total">
                <span>TOTAL</span>
                <strong>${formatBRL(total)}</strong>
            </div>
            <p style="text-align:right; font-size:13px; color:#16a34a; font-weight:600;">
                <i class="fab fa-pix"></i> ${formatBRL(pixTotal)} no PIX (5% OFF)
            </p>
            <p style="text-align:right; font-size:13px; color:#666;">
                ou em <strong>até 10x de ${formatBRL(total / 10)}</strong> sem juros
            </p>

            <button class="checkout-btn" onclick="openCheckout()">
                <i class="fas fa-lock"></i> FINALIZAR COMPRA
            </button>

            <div style="margin-top:20px; padding-top:20px; border-top:1px solid #e0e0e0; font-size:12px; color:#666;">
                <p style="margin-bottom:8px;"><i class="fas fa-shield-halved" style="color:#16a34a;"></i> Compra 100% segura</p>
                <p style="margin-bottom:8px;"><i class="fas fa-rotate-left" style="color:#16a34a;"></i> Troca garantida em 30 dias</p>
                <p><i class="fas fa-truck-fast" style="color:#16a34a;"></i> Entregamos em toda Campinas</p>
            </div>
        </div>
    `;
}

function applyCoupon() {
    const code = document.getElementById('coupon-code').value.trim().toUpperCase();
    if (!code) return;

    if (COUPONS[code]) {
        appliedCoupon = code;
        showToast(`<i class="fas fa-check-circle"></i> Cupom ${code} aplicado: ${COUPONS[code].label}`);
        renderCart();
    } else {
        showToast('<i class="fas fa-times-circle"></i> Cupom inválido', 'error');
    }
}

// ===== Checkout Modal =====
let selectedPayment = null;

function openCheckout() {
    const cart = getCart();
    if (cart.length === 0) {
        showToast('<i class="fas fa-exclamation-circle"></i> Sua sacola está vazia', 'error');
        return;
    }
    document.getElementById('checkout-modal').classList.add('active');
    document.body.style.overflow = 'hidden';
    bindPaymentEvents();
}

function closeCheckoutModal() {
    document.getElementById('checkout-modal').classList.remove('active');
    document.body.style.overflow = '';
    selectedPayment = null;
    document.getElementById('payment-details').innerHTML = '';
    document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected'));
    document.getElementById('confirm-payment').disabled = true;
}

function bindPaymentEvents() {
    document.querySelectorAll('.payment-option').forEach(option => {
        option.onclick = () => {
            document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected'));
            option.classList.add('selected');
            selectedPayment = option.dataset.method;
            renderPaymentDetails();
            document.getElementById('confirm-payment').disabled = false;
        };
    });

    document.getElementById('confirm-payment').onclick = confirmPayment;
}

function calculateTotal() {
    const cart = getCart();
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let shipping = subtotal >= 199 ? 0 : 19.90;
    let discount = 0;
    if (appliedCoupon) {
        const coupon = COUPONS[appliedCoupon];
        if (coupon) {
            if (coupon.freeShipping) shipping = 0;
            discount = subtotal * coupon.discount;
        }
    }
    return subtotal - discount + shipping;
}

function renderPaymentDetails() {
    const details = document.getElementById('payment-details');
    const total = calculateTotal();

    if (selectedPayment === 'pix') {
        const pixTotal = total * 0.95;
        details.innerHTML = `
            <div class="pix-qr">
                <i class="fab fa-pix"></i>
                <h3 style="margin-top:12px;">Pagamento via PIX</h3>
                <p style="margin-top:8px; color:#16a34a; font-weight:700; font-size:24px;">${formatBRL(pixTotal)}</p>
                <p style="font-size:12px; color:#666;">5% de desconto aplicado!</p>
                <div class="pix-key">
                    <strong>Chave PIX (CNPJ):</strong><br>
                    00.000.000/0001-00
                </div>
                <p style="font-size:13px; color:#666;">Após o pagamento, envie o comprovante para nosso WhatsApp:</p>
                <p style="margin-top:8px;"><strong>(19) 99784-8623</strong></p>
            </div>
        `;
    } else if (selectedPayment === 'credit') {
        let installments = '';
        for (let i = 1; i <= 10; i++) {
            const value = total / i;
            installments += `<option value="${i}">${i}x de ${formatBRL(value)} sem juros</option>`;
        }
        details.innerHTML = `
            <div class="credit-form">
                <input type="text" placeholder="Número do cartão" class="full" maxlength="19" id="card-number">
                <input type="text" placeholder="Nome no cartão" class="full" id="card-name">
                <input type="text" placeholder="MM/AA" maxlength="5" id="card-exp">
                <input type="text" placeholder="CVV" maxlength="4" id="card-cvv">
                <select class="full" id="card-installments">
                    ${installments}
                </select>
            </div>
            <div class="installments-list">
                <i class="fas fa-info-circle"></i> Parcelamento em até <strong>10x sem juros</strong> no cartão de crédito
            </div>
        `;
        document.getElementById('card-number').addEventListener('input', formatCardNumber);
        document.getElementById('card-exp').addEventListener('input', formatExpiry);
    } else if (selectedPayment === 'boleto') {
        details.innerHTML = `
            <div style="background:#f8f8f8; padding:24px; border-radius:8px; text-align:center;">
                <i class="fas fa-barcode" style="font-size:64px; color:#000;"></i>
                <h3 style="margin-top:12px;">Boleto Bancário</h3>
                <p style="margin-top:8px; font-size:24px; font-weight:700;">${formatBRL(total)}</p>
                <p style="margin-top:12px; color:#666; font-size:14px;">
                    Após confirmar, você receberá o boleto por e-mail.<br>
                    <strong>Vencimento: 3 dias úteis</strong>
                </p>
                <p style="margin-top:12px; font-size:13px; color:#999;">
                    Compensação em até 2 dias úteis após o pagamento
                </p>
            </div>
        `;
    } else if (selectedPayment === 'debit') {
        details.innerHTML = `
            <div class="credit-form">
                <input type="text" placeholder="Número do cartão" class="full" maxlength="19">
                <input type="text" placeholder="Nome no cartão" class="full">
                <input type="text" placeholder="MM/AA" maxlength="5">
                <input type="text" placeholder="CVV" maxlength="4">
            </div>
            <div class="installments-list">
                <i class="fas fa-bolt" style="color:#16a34a;"></i> <strong>Aprovação imediata</strong> - Total: ${formatBRL(total)}
            </div>
        `;
    } else if (selectedPayment === 'mercadopago') {
        details.innerHTML = `
            <div style="background:#e6f7ff; padding:24px; border-radius:8px; text-align:center; border:2px solid #00B1EA;">
                <h3 style="color:#00B1EA;">Pagar com Mercado Pago</h3>
                <p style="margin-top:12px; font-size:24px; font-weight:700;">${formatBRL(total)}</p>
                <p style="margin-top:12px; color:#666; font-size:14px;">
                    Você será redirecionado para o ambiente seguro do Mercado Pago.
                </p>
                <p style="margin-top:12px; font-size:13px; color:#666;">
                    <i class="fas fa-shield-halved"></i> Pagamento 100% seguro
                </p>
            </div>
        `;
    } else if (selectedPayment === 'whatsapp') {
        const cart = getCart();
        const itemList = cart.map(i =>
            `*${i.name}*\nTamanho: ${i.size} | Qtd: ${i.quantity}\n${formatBRL(i.price * i.quantity)}`
        ).join('\n\n');
        const message = encodeURIComponent(
            `Olá! Quero finalizar minha compra:\n\n${itemList}\n\n*TOTAL: ${formatBRL(total)}*\n\nPode me ajudar?`
        );
        details.innerHTML = `
            <div style="background:#dcfce7; padding:24px; border-radius:8px; text-align:center; border:2px solid #16a34a;">
                <i class="fab fa-whatsapp" style="font-size:64px; color:#25D366;"></i>
                <h3 style="margin-top:12px;">Finalizar pelo WhatsApp</h3>
                <p style="margin-top:8px; color:#666; font-size:14px;">
                    Atendimento personalizado da nossa equipe!
                </p>
                <p style="margin-top:12px; font-size:24px; font-weight:700;">${formatBRL(total)}</p>
                <a href="https://wa.me/5519997848623?text=${message}" target="_blank" class="btn btn-whatsapp" style="margin-top:16px;">
                    <i class="fab fa-whatsapp"></i> ABRIR WHATSAPP
                </a>
            </div>
        `;
    }
}

function formatCardNumber(e) {
    let v = e.target.value.replace(/\s/g, '').replace(/\D/g, '');
    v = v.match(/.{1,4}/g)?.join(' ') || v;
    e.target.value = v;
}

function formatExpiry(e) {
    let v = e.target.value.replace(/\D/g, '');
    if (v.length >= 2) v = v.slice(0, 2) + '/' + v.slice(2, 4);
    e.target.value = v;
}

function confirmPayment() {
    if (!selectedPayment) return;

    const cart = getCart();
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let shipping = subtotal >= 199 ? 0 : 19.90;
    let discount = 0;
    if (appliedCoupon) {
        const c = COUPONS[appliedCoupon];
        if (c) {
            if (c.freeShipping) shipping = 0;
            discount = subtotal * c.discount;
        }
    }
    const total = subtotal - discount + shipping;

    let methodLabel = {
        pix: 'PIX',
        credit: 'Cartão de Crédito',
        boleto: 'Boleto Bancário',
        debit: 'Cartão de Débito',
        mercadopago: 'Mercado Pago',
        whatsapp: 'WhatsApp'
    }[selectedPayment];

    // Get customer info (logged-in user or anonymous)
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    const customer = user ? {
        name: user.name,
        email: user.email,
        phone: user.phone || ''
    } : {
        name: 'Cliente Anônimo',
        email: '',
        phone: ''
    };

    // Persist order
    let order = { id: 'BRAS' + Date.now().toString().slice(-8) };
    if (typeof createOrder === 'function') {
        order = createOrder({
            customer,
            items: cart,
            subtotal,
            discount,
            shipping,
            total,
            paymentMethod: methodLabel,
            coupon: appliedCoupon
        });
    }
    const orderId = order.id;

    // Decrement stock
    if (typeof getAllProducts === 'function') {
        const products = getAllProducts();
        cart.forEach(item => {
            const idx = products.findIndex(p => p.id === item.id);
            if (idx > -1) {
                products[idx].stock = Math.max(0, (products[idx].stock || 0) - item.quantity);
            }
        });
        saveAllProducts(products);
    }

    closeCheckoutModal();

    // Show success screen
    document.getElementById('cart-layout').innerHTML = `
        <div class="cart-items" style="grid-column: 1/-1; text-align:center; padding: 60px 20px;">
            <div style="width:100px; height:100px; background:#16a34a; border-radius:50%; display:flex; align-items:center; justify-content:center; margin:0 auto 24px; animation:pulse 1.5s infinite;">
                <i class="fas fa-check" style="font-size:48px; color:#fff;"></i>
            </div>
            <h2 style="font-family:'Bebas Neue',sans-serif; font-size:42px; margin-bottom:8px;">PEDIDO REALIZADO!</h2>
            <p style="color:#666; font-size:16px;">Obrigado pela sua compra! Nossa equipe entrará em contato em breve.</p>
            <div style="background:#f8f8f8; padding:24px; border-radius:8px; max-width:500px; margin:24px auto;">
                <p style="margin:8px 0;"><strong>Número do Pedido:</strong> #${orderId}</p>
                <p style="margin:8px 0;"><strong>Forma de Pagamento:</strong> ${methodLabel}</p>
                <p style="margin:8px 0;"><strong>Total:</strong> ${formatBRL(total)}</p>
            </div>
            <p style="margin-bottom:24px; color:#666; font-size:14px;">
                Em caso de dúvidas, entre em contato pelo WhatsApp:<br>
                <strong>(19) 99784-8623</strong> ou <strong>(19) 99701-8328</strong>
            </p>
            <a href="index.html" class="btn btn-primary"><i class="fas fa-home"></i> VOLTAR PARA O INÍCIO</a>
        </div>
    `;

    // Clear cart
    localStorage.removeItem('lojao_cart');
    updateCartCount();
}

document.addEventListener('DOMContentLoaded', () => {
    renderCart();
});
