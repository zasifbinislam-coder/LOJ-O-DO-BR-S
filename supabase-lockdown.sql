-- ============================================================
-- LOCKDOWN MIGRATION — run ONCE in the Supabase SQL editor of the LIVE project.
-- Run it AFTER deploying the new code and setting the Vercel env vars
-- (SUPABASE_SERVICE_ROLE_KEY, SESSION_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD).
-- ============================================================

-- 1) orders gets an owner column, used by /api/my-orders
ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id BIGINT;
UPDATE orders o SET user_id = u.id FROM users u
  WHERE o.user_id IS NULL AND o.customer->>'email' <> '' AND lower(o.customer->>'email') = lower(u.email);

-- 2) remove EVERY public policy on the data tables (anon is denied; the API uses the service role)
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT policyname, tablename FROM pg_policies
           WHERE schemaname='public' AND tablename IN ('products','orders','users','coupons','settings') LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;

-- 3) the admin login no longer lives in the database
UPDATE settings SET data = data - 'adminUsername' - 'adminPassword' WHERE id = 1;

-- 4) storage: keep public read of product images, remove public upload/update/delete
DROP POLICY IF EXISTS "Anon upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Anon update product images" ON storage.objects;
DROP POLICY IF EXISTS "Anon delete product images" ON storage.objects;

-- 5) atomic checkout function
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

-- NOTE: existing customer passwords are still plaintext until each customer next logs in
-- (the API upgrades them to scrypt hashes at login). Passwords already exposed publicly
-- should be treated as compromised: ask customers to reset them if you can.
