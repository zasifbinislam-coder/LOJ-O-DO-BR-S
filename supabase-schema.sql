-- =====================================================
-- LOJÃO DO BRÁS CAMPINAS - Supabase Database Schema
-- Run this entire file in Supabase SQL Editor
-- =====================================================

-- Drop existing tables (if you want a clean reset, uncomment)
-- DROP TABLE IF EXISTS orders CASCADE;
-- DROP TABLE IF EXISTS users CASCADE;
-- DROP TABLE IF EXISTS products CASCADE;
-- DROP TABLE IF EXISTS coupons CASCADE;
-- DROP TABLE IF EXISTS settings CASCADE;

-- =====================================================
-- TABLES
-- =====================================================

-- PRODUCTS
CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  old_price DECIMAL(10,2),
  installments TEXT,
  sizes JSONB DEFAULT '[]'::jsonb,
  colors JSONB DEFAULT '[]'::jsonb,
  rating DECIMAL(3,2) DEFAULT 5.0,
  reviews INTEGER DEFAULT 0,
  stock INTEGER DEFAULT 0,
  badge TEXT,
  image TEXT NOT NULL,
  bestseller BOOLEAN DEFAULT FALSE,
  featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ORDERS
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer JSONB NOT NULL,
  items JSONB NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  discount DECIMAL(10,2) DEFAULT 0,
  shipping DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(10,2) NOT NULL,
  payment_method TEXT,
  coupon TEXT,
  user_id BIGINT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- USERS (custom table, separate from auth.users)
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  cpf TEXT,
  password TEXT NOT NULL,
  birthdate DATE,
  gender TEXT,
  addresses JSONB DEFAULT '[]'::jsonb,
  wishlist JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- COUPONS
CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  type TEXT DEFAULT 'percent',
  discount DECIMAL(5,4) DEFAULT 0,
  min_value DECIMAL(10,2) DEFAULT 0,
  free_shipping BOOLEAN DEFAULT FALSE,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SETTINGS (single row store)
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (id = 1)
);

-- =====================================================
-- INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured) WHERE featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_products_bestseller ON products(bestseller) WHERE bestseller = TRUE;
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Drop old policies if any
DROP POLICY IF EXISTS "Anyone can read products" ON products;
DROP POLICY IF EXISTS "Anyone can write products" ON products;
DROP POLICY IF EXISTS "Anyone can read orders" ON orders;
DROP POLICY IF EXISTS "Anyone can write orders" ON orders;
DROP POLICY IF EXISTS "Anyone can read users" ON users;
DROP POLICY IF EXISTS "Anyone can write users" ON users;
DROP POLICY IF EXISTS "Anyone can read coupons" ON coupons;
DROP POLICY IF EXISTS "Anyone can write coupons" ON coupons;
DROP POLICY IF EXISTS "Anyone can read settings" ON settings;
DROP POLICY IF EXISTS "Anyone can write settings" ON settings;

-- SECURITY MODEL
-- The browser only uses the public anon key. Everything sensitive goes through the
-- serverless API (api/*.js) with the service-role key, which bypasses RLS.
--   products, coupons, settings : NO anon policy  -> served by /api/public (sanitized)
--   orders, users               : NO anon policy  -> only the API can read/write
-- (RLS enabled + no policy = anon is denied everything.)

DROP POLICY IF EXISTS "Anyone can read products" ON products;
DROP POLICY IF EXISTS "Anyone can read coupons" ON coupons;
DROP POLICY IF EXISTS "Anyone can read settings" ON settings;

-- Atomic checkout: reserve stock and insert the order in one transaction.
CREATE OR REPLACE FUNCTION public.place_order(
  p_id TEXT, p_user_id BIGINT, p_customer JSONB, p_items JSONB,
  p_subtotal NUMERIC, p_discount NUMERIC, p_shipping NUMERIC, p_total NUMERIC,
  p_payment TEXT, p_coupon TEXT
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE it JSONB; pid BIGINT; q INT; cur INT;
BEGIN
  FOR it IN SELECT e FROM jsonb_array_elements(p_items) e ORDER BY (e->>'id')::BIGINT LOOP
    pid := (it->>'id')::BIGINT; q := (it->>'quantity')::INT;
    SELECT stock INTO cur FROM products WHERE id = pid FOR UPDATE;
    IF cur IS NULL THEN RAISE EXCEPTION 'product_not_found:%', pid; END IF;
    IF cur < q THEN RAISE EXCEPTION 'out_of_stock:%', pid; END IF;
    UPDATE products SET stock = stock - q, updated_at = NOW() WHERE id = pid;
  END LOOP;
  INSERT INTO orders (id, user_id, customer, items, subtotal, discount, shipping, total, payment_method, coupon, status)
  VALUES (p_id, p_user_id, p_customer, p_items, p_subtotal, p_discount, p_shipping, p_total, p_payment, p_coupon, 'pending');
END $$;
REVOKE ALL ON FUNCTION public.place_order(TEXT,BIGINT,JSONB,JSONB,NUMERIC,NUMERIC,NUMERIC,NUMERIC,TEXT,TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_order(TEXT,BIGINT,JSONB,JSONB,NUMERIC,NUMERIC,NUMERIC,NUMERIC,TEXT,TEXT) TO service_role;

-- =====================================================
-- DEFAULT SETTINGS
-- =====================================================
INSERT INTO settings (id, data) VALUES (1, '{
  "storeName": "Lojão do Brás Campinas",
  "subName": "MS Shanza Modas",
  "cnpj": "00.000.000/0001-00",
  "phone1": "(19) 99784-8623",
  "phone2": "(19) 99701-8328",
  "address1": "Av. Senador Antônio Lacerda Franco, 168",
  "address2": "Rua Anajé, 130 - Ouro Verde",
  "hours": "Seg à Sáb: 9h às 19h | Dom: 9h às 16h",
  "instagram": "@lojaodobrascampinas",
  "pixKey": "00.000.000/0001-00",
  "pixDiscount": 5,
  "freeShippingMin": 199,
  "maxInstallments": 10
}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- DEFAULT COUPONS
-- =====================================================
INSERT INTO coupons (code, label, type, discount, min_value, free_shipping, active) VALUES
  ('BRAS10', '10% OFF', 'percent', 0.10, 0, FALSE, TRUE),
  ('PRIMEIRACOMPRA', '15% OFF - Primeira Compra', 'percent', 0.15, 0, FALSE, TRUE),
  ('FRETE', 'Frete Grátis', 'shipping', 0, 99, TRUE, TRUE),
  ('BLACK20', '20% OFF Black Friday', 'percent', 0.20, 200, FALSE, FALSE)
ON CONFLICT (code) DO NOTHING;

-- =====================================================
-- STORAGE BUCKET FOR PRODUCT IMAGES
-- =====================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Drop old storage policies
DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
DROP POLICY IF EXISTS "Anon upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Anon update product images" ON storage.objects;
DROP POLICY IF EXISTS "Anon delete product images" ON storage.objects;

-- Storage policies
CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

-- Uploads/updates/deletes go through signed URLs created by /api/admin-db (service role).

-- =====================================================
-- DONE! Your database is ready.
-- =====================================================
