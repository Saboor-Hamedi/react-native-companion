-- ==========================================
-- Supabase RLS Setup for Companion Tables
-- Run this in Supabase → SQL Editor to fix error 42501
-- ("new row violates row-level security policy")
-- ==========================================

-- Option A: Allow Companion's API routes (using publishable key) full access
-- while keeping Supabase schema organized under public.*
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_history DISABLE ROW LEVEL SECURITY;
