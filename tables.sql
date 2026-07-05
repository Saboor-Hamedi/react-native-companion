-- ==========================================
-- Neon DB PostgreSQL Schema
-- Project: Companion (AI Knowledge Catalog)
-- ==========================================

-- Enable the pgcrypto extension for generating UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==========================================
-- ENUMS
-- ==========================================
CREATE TYPE auth_provider_enum AS ENUM ('email', 'google');
CREATE TYPE user_role_enum AS ENUM ('admin', 'reader');
CREATE TYPE post_status_enum AS ENUM ('public', 'private');
CREATE TYPE payment_status_enum AS ENUM ('completed', 'pending', 'failed');

-- ==========================================
-- 1. USERS TABLE
-- ==========================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    auth_provider auth_provider_enum NOT NULL DEFAULT 'email',
    provider_id VARCHAR(255), -- Google sub ID etc.
    role user_role_enum NOT NULL DEFAULT 'reader',
    full_name VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE users ADD COLUMN password_hash VARCHAR(255);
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

-- Note: Ensure pg_trgm extension is created in your database
-- CREATE EXTENSION IF NOT EXISTS pg_trgm;
-- CREATE INDEX IF NOT EXISTS posts_title_trgm_idx ON posts USING GIN (title gin_trgm_ops);
-- CREATE INDEX IF NOT EXISTS posts_content_trgm_idx ON posts USING GIN (content gin_trgm_ops);

-- ==========================================
-- 3. PURCHASES TABLE
-- ==========================================
CREATE TABLE purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    amount_paid DECIMAL(10, 2) NOT NULL,
    payment_status payment_status_enum NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Ensure a user can only buy a specific post once
    CONSTRAINT unique_user_post_purchase UNIQUE (user_id, post_id)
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
-- Fast sorting for feeds
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX idx_posts_is_featured ON posts(is_featured);
CREATE INDEX idx_posts_status ON posts(status);

-- Fast lookups for user relationships
CREATE INDEX idx_posts_author_id ON posts(author_id);
CREATE INDEX idx_purchases_user_id ON purchases(user_id);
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
