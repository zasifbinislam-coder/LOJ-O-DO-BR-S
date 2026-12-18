# Lojão do Brás Campinas - E-commerce Website

Full e-commerce website for **MS Shanza Modas - Lojão do Brás Campinas**, a clothing shop in Brazil specializing in Men's, Women's, Kids and Plus Size fashion.

## Features

### Customer Side
- Home with hero slider, featured products, bestsellers
- Category pages: Masculino, Feminino, Infantil, Plus Size, Acessórios, Calçados, Lingerie
- Filters (size, color, price range), sorting
- Product quick-view modal with size/color selection
- Wishlist (heart-button favorites)
- Shopping cart with discount coupons
- Brazilian payment systems: PIX (5% off), Credit Card (10x sem juros), Boleto, Mercado Pago, WhatsApp checkout
- User registration / login
- My Account: profile, orders, wishlist, addresses (with CEP autocomplete via ViaCEP API), security
- Contact page + FAQ
- Multi-language support (PT ↔ EN toggle)

### Admin Panel (`/admin.html`)
- Login: username/password come from server environment variables (see Security setup)
- Dashboard with stats (products, revenue, orders, customers)
- Products CRUD with image upload
- Orders management with status tracking
- Customer database
- Coupon management
- Banner / hero slider control
- Store settings (CNPJ, phones, addresses, hours, PIX, etc.)
- Backup / Restore (JSON export/import)
- Stock management with low stock alerts
- WhatsApp customer contact

## Tech Stack

- Pure HTML / CSS / JavaScript (no framework)
- localStorage-based persistence
- Font Awesome icons
- Google Fonts (Bebas Neue + Montserrat)
- ViaCEP API for Brazilian postal code lookup

## Run Locally

```bash
npx serve -p 8765
```

Then visit `http://localhost:8765`.

## Project Structure

```
.
├── index.html              # Home
├── masculino.html          # Men's
├── feminino.html           # Women's
├── infantil.html           # Kids
├── plus-size.html          # Plus Size
├── carrinho.html           # Cart + Checkout
├── login.html              # Sign in / Register
├── minha-conta.html        # User account
├── contato.html            # Contact + FAQ
├── sobre.html              # About
├── admin.html              # Admin login
├── admin-dashboard.html    # Admin panel
├── css/
│   ├── style.css           # Main styles
│   └── admin.css           # Admin styles
└── js/
    ├── products.js         # Product catalog
    ├── storage.js          # localStorage helpers
    ├── translations.js     # PT/EN dictionary
    ├── script.js           # Main script
    ├── category.js         # Category page logic
    ├── cart.js             # Cart + checkout
    ├── account.js          # User account
    └── admin.js            # Admin dashboard logic
```

## Contact

- WhatsApp: (19) 99784-8623 / (19) 99701-8328
- Endereços: Av. Senador Antônio Lacerda Franco, 168 / Rua Anajé, 130 - Ouro Verde, Campinas/SP

---

Developed by **zBi**


## Security setup (required)

The browser no longer talks to the database tables directly. Catalogue data comes from `/api/public`; customers use `/api/auth`, `/api/checkout` and `/api/my-orders`; the admin panel uses `/api/admin-login` and `/api/admin-db`.

1. **Vercel → Settings → Environment Variables (Production):**
   - `SUPABASE_SERVICE_ROLE_KEY` — Supabase → Project Settings → API (server only).
   - `SESSION_SECRET` — long random string (`openssl rand -hex 32`).
   - `ADMIN_USERNAME` and `ADMIN_PASSWORD` — choose NEW values; the old default login was public in this repo and must be treated as burned.
2. Deploy, then run `supabase-lockdown.sql` once in the Supabase SQL editor. It removes all public read/write on products/orders/users/coupons/settings, removes the admin login from the settings row, adds `orders.user_id` and the atomic `place_order` function.
3. Existing customer passwords were stored in plaintext and were readable by anyone with the anon key. They are upgraded to scrypt hashes the next time each customer logs in; consider asking customers to reset them.

What the server now enforces: prices, coupon discount and shipping are recomputed from the database; stock is reserved in the same transaction that creates the order (no overselling); only the order owner or admin can read an order.

Known limits: card details typed in the checkout form are not processed or stored (payment is recorded as a label only; no payment gateway is integrated yet); coupon codes that are active are visible to visitors; shipping is a flat 19.90 unless free-shipping applies.

Tests: `npm test`.
