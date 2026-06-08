-- Migration: Create tables for CxGenie integrations
-- Date: 2026-06-08

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 1. cxgenie_bot_knowledge
-- ==========================================
CREATE TABLE IF NOT EXISTS public.cxgenie_bot_knowledge (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type TEXT NOT NULL CHECK (type IN ('Q_AND_A', 'URL')),
    content TEXT NOT NULL,
    content_value TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    synced_to_cxgenie BOOLEAN DEFAULT false
);

ALTER TABLE public.cxgenie_bot_knowledge ENABLE ROW LEVEL SECURITY;

-- Allow read access to authenticated users
CREATE POLICY "Allow read access to authenticated users" 
ON public.cxgenie_bot_knowledge FOR SELECT 
TO authenticated 
USING (true);

-- ==========================================
-- 2. cxgenie_tickets
-- ==========================================
CREATE TABLE IF NOT EXISTS public.cxgenie_tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cxgenie_ticket_id TEXT UNIQUE NOT NULL,
    customer_whatsapp TEXT,
    status TEXT,
    priority TEXT,
    content TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.cxgenie_tickets ENABLE ROW LEVEL SECURITY;

-- Allow read access to authenticated users
CREATE POLICY "Allow read access to authenticated users" 
ON public.cxgenie_tickets FOR SELECT 
TO authenticated 
USING (true);

-- ==========================================
-- 3. cxgenie_sessions
-- ==========================================
CREATE TABLE IF NOT EXISTS public.cxgenie_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cxgenie_session_id TEXT UNIQUE NOT NULL,
    customer_whatsapp TEXT,
    status TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.cxgenie_sessions ENABLE ROW LEVEL SECURITY;

-- Allow read access to authenticated users
CREATE POLICY "Allow read access to authenticated users" 
ON public.cxgenie_sessions FOR SELECT 
TO authenticated 
USING (true);

-- ==========================================
-- 4. Supabase Webhook Triggers for n8n
-- ==========================================
-- Note: Realtime must be enabled for these tables so n8n or the frontend can listen to them.
-- In Supabase, you can enable Realtime for these tables in the dashboard: Database -> Replication.

-- The service_role key used by n8n bypasses RLS, so it will have full access to these tables automatically.
