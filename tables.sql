-- ==========================================
-- Neon DB PostgreSQL Schema
-- Project: Companion (AI Knowledge Catalog)
-- Copy-paste ready for a fresh PostgreSQL / Neon database
-- ==========================================

-- Enable the pgcrypto extension for generating UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- Optional: trigram search extension for fast ILIKE / fuzzy search across millions of posts
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ==========================================
-- ENUMS
-- ==========================================
CREATE TYPE auth_provider_enum AS ENUM ('email', 'google');
CREATE TYPE user_role_enum AS ENUM ('admin', 'reader');
CREATE TYPE post_status_enum AS ENUM ('public', 'private');
CREATE TYPE payment_status_enum AS ENUM ('completed', 'pending', 'failed', 'refunded');
CREATE TYPE payment_provider_enum AS ENUM ('paypal', 'manual');

-- ==========================================
-- 1. USERS TABLE
-- ==========================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    auth_provider auth_provider_enum NOT NULL DEFAULT 'email',
    provider_id VARCHAR(255), -- Google sub ID etc.
    role user_role_enum NOT NULL DEFAULT 'reader',
    full_name VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 2. POSTS TABLE
-- ==========================================
CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    cover_image TEXT, -- Used for App UI and WhatsApp/Social Share Thumbnails
    prompt_used TEXT,
    tone VARCHAR(50),
    status post_status_enum NOT NULL DEFAULT 'public',
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    likes_count INTEGER NOT NULL DEFAULT 0,
    category VARCHAR(50),
    thumbnail_style VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 2b. SEARCH HISTORY TABLE
-- ==========================================
CREATE TABLE search_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    query TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 3. PURCHASES TABLE (PayPal Ready)
-- ==========================================
CREATE TABLE purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    amount_paid DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    payment_provider payment_provider_enum NOT NULL DEFAULT 'paypal',
    payment_status payment_status_enum NOT NULL DEFAULT 'pending',
    paypal_order_id VARCHAR(255) UNIQUE,
    paypal_capture_id VARCHAR(255),
    payer_email VARCHAR(255),
    payer_name VARCHAR(255),
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Ensure a user can only buy a specific post once
    CONSTRAINT unique_user_post_purchase UNIQUE (user_id, post_id)
);

-- ==========================================
-- 3b. PAYMENT TRANSACTIONS TABLE (PayPal Audit Log)
-- ==========================================
CREATE TABLE payment_transactions (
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

-- ==========================================
-- 4. LIKES TABLE
-- ==========================================
CREATE TABLE likes (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Ensure a user can only like a post once
    PRIMARY KEY (user_id, post_id)
);

-- ==========================================
-- INDEXES FOR SCALABLE PERFORMANCE
-- ==========================================
-- Fast sorting & filtering for feeds
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX idx_posts_is_featured ON posts(is_featured);
CREATE INDEX idx_posts_status ON posts(status);
CREATE INDEX idx_posts_category ON posts(category);

-- Fast trigram search across millions of posts
CREATE INDEX IF NOT EXISTS posts_title_trgm_idx ON posts USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS posts_content_trgm_idx ON posts USING GIN (content gin_trgm_ops);

-- Fast lookups for user & payment relationships
CREATE INDEX idx_posts_author_id ON posts(author_id);
CREATE INDEX idx_purchases_user_id ON purchases(user_id);
CREATE INDEX idx_purchases_paypal_order_id ON purchases(paypal_order_id);
CREATE INDEX idx_purchases_payment_status ON purchases(payment_status);
CREATE INDEX idx_payment_tx_user_id ON payment_transactions(user_id);
CREATE INDEX idx_payment_tx_paypal_order_id ON payment_transactions(paypal_order_id);
CREATE INDEX idx_likes_post_id ON likes(post_id);

-- ==========================================
-- TRIGGERS: auto-update updated_at columns
-- ==========================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_posts_updated_at
    BEFORE UPDATE ON posts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_purchases_updated_at
    BEFORE UPDATE ON purchases
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
