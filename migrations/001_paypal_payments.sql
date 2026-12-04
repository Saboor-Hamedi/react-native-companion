-- ==========================================
-- Migration 001: PayPal Payments & Scalable Search Indexes
-- Safe & idempotent for existing Neon PostgreSQL databases
-- ==========================================

-- 1. Enable trigram extension for fast full-text search
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 2. Add new payment enums / enum values safely
DO $$
BEGIN
    CREATE TYPE payment_provider_enum AS ENUM ('paypal', 'manual');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

ALTER TYPE payment_status_enum ADD VALUE IF NOT EXISTS 'refunded';

-- 3. Extend existing purchases table with PayPal columns
ALTER TABLE purchases
    ADD COLUMN IF NOT EXISTS currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    ADD COLUMN IF NOT EXISTS payment_provider payment_provider_enum NOT NULL DEFAULT 'paypal',
    ADD COLUMN IF NOT EXISTS paypal_order_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS paypal_capture_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS payer_email VARCHAR(255),
    ADD COLUMN IF NOT EXISTS payer_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS note TEXT,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

-- Add unique index on paypal_order_id if missing
CREATE UNIQUE INDEX IF NOT EXISTS idx_purchases_paypal_order_id_unique
    ON purchases(paypal_order_id)
    WHERE paypal_order_id IS NOT NULL;

-- 4. Create PayPal payment audit log table
CREATE TABLE IF NOT EXISTS payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_id UUID REFERENCES purchases(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    provider payment_provider_enum NOT NULL DEFAULT 'paypal',
    paypal_order_id VARCHAR(255),
    paypal_capture_id VARCHAR(255),
    payer_email VARCHAR(255),
    payer_name VARCHAR(255),
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    status payment_status_enum NOT NULL DEFAULT 'pending',
    raw_payload JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Add new performance indexes safely
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
CREATE INDEX IF NOT EXISTS posts_title_trgm_idx ON posts USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS posts_content_trgm_idx ON posts USING GIN (content gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_purchases_payment_status ON purchases(payment_status);
CREATE INDEX IF NOT EXISTS idx_payment_tx_user_id ON payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_tx_paypal_order_id ON payment_transactions(paypal_order_id);

-- 6. Auto-update updated_at on purchases
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

DROP TRIGGER IF EXISTS update_purchases_updated_at ON purchases;
CREATE TRIGGER update_purchases_updated_at
    BEFORE UPDATE ON purchases
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
