/* ============================================
   CATEGORY PAGE LOGIC
   Handles filters, sorting, rendering products
   ============================================ */

let currentCategory = null;
let activeFilters = {
    subcategories: [],
    sizes: [],
    colors: [],
    priceRanges: []
};
let currentSort = 'featured';

async function initCategoryPage(category) {
    currentCategory = category;
    if (typeof DB !== 'undefined') {
        await DB.bootstrap();
    }
    renderCategoryProducts();
    bindFilterEvents();
    bindSortEvents();
}

function renderCategoryProducts() {
    let products = getProductsByCategory(currentCategory);

    // Apply subcategory filter
    if (activeFilters.subcategories.length > 0) {
        products = products.filter(p => activeFilters.subcategories.includes(p.subcategory));
    }

    // Apply size filter
    if (activeFilters.sizes.length > 0) {
        products = products.filter(p =>
            p.sizes.some(s => activeFilters.sizes.includes(s))
        );
    }

    // Apply color filter
    if (activeFilters.colors.length > 0) {
        products = products.filter(p =>
            p.colors.some(c => activeFilters.colors.some(fc => c.toLowerCase().includes(fc.toLowerCase())))
        );
    }

    // Apply price range filter
    if (activeFilters.priceRanges.length > 0) {
        products = products.filter(p => {
            return activeFilters.priceRanges.some(range => {
                if (range === 'under-50') return p.price < 50;
                if (range === '50-100') return p.price >= 50 && p.price <= 100;
                if (range === '100-200') return p.price > 100 && p.price <= 200;
                if (range === 'over-200') return p.price > 200;
                return false;
            });
        });
    }

    // Apply sorting
    products = sortProducts(products, currentSort);

    // Render
    const container = document.getElementById('category-products');
    if (!container) return;

    if (products.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align:center; padding: 60px 20px;">
                <i class="fas fa-search" style="font-size:64px;color:#ddd;margin-bottom:16px;"></i>
                <h3>Nenhum produto encontrado</h3>
                <p style="color:#666;margin-top:8px;">Tente ajustar os filtros ou nos chame no WhatsApp!</p>
            </div>
        `;
    } else {
        container.innerHTML = products.map(renderProductCard).join('');
        bindProductEvents();
    }

    // Update count
    const countEl = document.getElementById('result-count');
    if (countEl) countEl.textContent = products.length;
}

function sortProducts(products, sort) {
    const sorted = [...products];
    switch (sort) {
        case 'price-asc':
            return sorted.sort((a, b) => a.price - b.price);
        case 'price-desc':
            return sorted.sort((a, b) => b.price - a.price);
        case 'rating':
            return sorted.sort((a, b) => b.rating - a.rating);
        case 'newest':
            return sorted.sort((a, b) => b.id - a.id);
        case 'featured':
        default:
            return sorted.sort((a, b) => (b.bestseller ? 1 : 0) - (a.bestseller ? 1 : 0));
    }
}

function bindFilterEvents() {
    // Subcategory filters
    document.querySelectorAll('.filter-options input[data-sub]').forEach(input => {
        input.addEventListener('change', () => {
            const sub = input.dataset.sub;
            if (input.checked) {
                if (!activeFilters.subcategories.includes(sub)) {
                    activeFilters.subcategories.push(sub);
                }
            } else {
                activeFilters.subcategories = activeFilters.subcategories.filter(s => s !== sub);
            }
            renderCategoryProducts();
        });
    });

    // Size filters
    document.querySelectorAll('.size-filter button').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.classList.toggle('active');
            const size = btn.textContent.trim();
            if (btn.classList.contains('active')) {
                if (!activeFilters.sizes.includes(size)) {
                    activeFilters.sizes.push(size);
                }
            } else {
                activeFilters.sizes = activeFilters.sizes.filter(s => s !== size);
            }
            renderCategoryProducts();
        });
    });

    // Color filters
    document.querySelectorAll('.filter-options input[type="checkbox"]').forEach(input => {
        if (input.dataset.sub) return;
        input.addEventListener('change', () => {
            const label = input.parentElement.textContent.trim();
            if (input.checked) {
                activeFilters.colors.push(label);
            } else {
                activeFilters.colors = activeFilters.colors.filter(c => c !== label);
            }
            renderCategoryProducts();
        });
    });
}

function bindSortEvents() {
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', () => {
            currentSort = sortSelect.value;
            renderCategoryProducts();
        });
    }
}
