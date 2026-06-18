-- Migration: Fix profiles id default and create client_passes table
-- Date: 2026-06-08

-- 1. Add default uuid generator to profiles id so registration works without passing explicit id
ALTER TABLE public.profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- 2. Create client_passes table to persist client session passes in the database
CREATE TABLE IF NOT EXISTS public.client_passes (
    id TEXT PRIMARY KEY, -- ONOA-CARD-whatsapp
    client_name TEXT NOT NULL,
    whatsapp TEXT NOT NULL UNIQUE,
    card_name TEXT NOT NULL DEFAULT '1 Séance Offerte - Black Card',
    amount NUMERIC DEFAULT 5000,
    registered_date TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'consumed')),
    consumed_at TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Enable RLS on client_passes
ALTER TABLE public.client_passes ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS policies for client_passes
DROP POLICY IF EXISTS "Allow public read of client_passes" ON public.client_passes;
CREATE POLICY "Allow public read of client_passes" ON public.client_passes FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "Allow public insert to client_passes" ON public.client_passes;
CREATE POLICY "Allow public insert to client_passes" ON public.client_passes FOR INSERT TO public WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update of client_passes" ON public.client_passes;
CREATE POLICY "Allow public update of client_passes" ON public.client_passes FOR UPDATE TO public USING (true);

-- 5. Set set_updated_at trigger
DROP TRIGGER IF EXISTS set_updated_at_client_passes ON public.client_passes;
CREATE TRIGGER set_updated_at_client_passes
    BEFORE UPDATE ON public.client_passes
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Enable Realtime on client_passes
ALTER PUBLICATION supabase_realtime ADD TABLE public.client_passes;
