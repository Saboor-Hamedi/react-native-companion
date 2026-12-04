-- ==========================================
-- Migration 002: Manager Role & YouTube Links on Posts
-- Safe & idempotent for Supabase PostgreSQL
-- ==========================================

-- 1. Add 'manager' to the existing user_role_enum type
ALTER TYPE public.user_role_enum ADD VALUE IF NOT EXISTS 'manager';

-- 2. Add optional youtube_url column to posts
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS youtube_url TEXT;
