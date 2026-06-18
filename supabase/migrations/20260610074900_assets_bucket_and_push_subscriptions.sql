-- Migration: Create assets storage bucket + push_subscriptions table
-- Date: 2026-06-10
-- Description: 
--   1. Creates the 'assets' storage bucket (public, 25MB limit)
--   2. Configures RLS policies for public read + authenticated write
--   3. Creates push_subscriptions table for Web Push notification endpoints

-- ============================================================
-- 1. Storage Bucket: assets
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'assets',
  'assets',
  true,
  26214400, -- 25MB
  ARRAY[
    'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml',
    'video/mp4', 'video/webm', 'video/quicktime',
    'application/pdf'
  ]
) ON CONFLICT (id) DO NOTHING;

-- Public read access
DROP POLICY IF EXISTS "Public read access on assets" ON storage.objects;
CREATE POLICY "Public read access on assets" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'assets');

-- Authenticated upload
DROP POLICY IF EXISTS "Authenticated upload to assets" ON storage.objects;
CREATE POLICY "Authenticated upload to assets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'assets');

-- Authenticated update (for upsert)
DROP POLICY IF EXISTS "Authenticated update on assets" ON storage.objects;
CREATE POLICY "Authenticated update on assets" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'assets')
  WITH CHECK (bucket_id = 'assets');

-- Authenticated delete
DROP POLICY IF EXISTS "Authenticated delete on assets" ON storage.objects;
CREATE POLICY "Authenticated delete on assets" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'assets');

-- ============================================================
-- 2. Table: push_subscriptions (Web Push API endpoints)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth_key text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(user_id, endpoint)
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Users can only manage their own subscriptions
CREATE POLICY "Users manage own push subscriptions" ON public.push_subscriptions
  FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);
