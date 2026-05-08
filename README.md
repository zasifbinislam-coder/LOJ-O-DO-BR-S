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
- Login: `admin` / `REMOVED-PASSWORD`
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
