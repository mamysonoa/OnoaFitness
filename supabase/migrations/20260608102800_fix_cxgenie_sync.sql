-- Migration: Fix CxGenie sync issues (Audit 2026-06-08)
-- Creates missing tables and fixes schema problems

-- ==========================================
-- 1. whatsapp_verification_codes (BUG #2 - Manquante)
-- Table nécessaire au flux inversé d'authentification WhatsApp
-- ==========================================
CREATE TABLE IF NOT EXISTS public.whatsapp_verification_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT NOT NULL UNIQUE,
    whatsapp_number TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'expired')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.whatsapp_verification_codes ENABLE ROW LEVEL SECURITY;

-- L'anon key doit pouvoir insérer des codes (depuis la PWA)
CREATE POLICY "Allow anon insert verification codes"
ON public.whatsapp_verification_codes FOR INSERT
TO anon
WITH CHECK (true);

-- L'anon key doit pouvoir lire les codes pour écouter les changements realtime
CREATE POLICY "Allow anon select verification codes"
ON public.whatsapp_verification_codes FOR SELECT
TO anon
USING (true);

-- Le service_role (n8n) peut tout faire
CREATE POLICY "Allow service_role full access"
ON public.whatsapp_verification_codes FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Activer Realtime pour cette table (nécessaire pour le flux inversé)
ALTER PUBLICATION supabase_realtime ADD TABLE public.whatsapp_verification_codes;

-- ==========================================
-- 2. cxgenie_leads (BUG #5 - profiles lié à auth.users)
-- Table séparée pour les prospects capturés par CxGenie
-- PAS de FK vers auth.users, clé d'upsert sur whatsapp
-- ==========================================
CREATE TABLE IF NOT EXISTS public.cxgenie_leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name TEXT NOT NULL DEFAULT 'Prospect ONOA',
    whatsapp TEXT,
    email TEXT,
    country_code TEXT DEFAULT '+225',
    source TEXT DEFAULT 'cxgenie_chatbot',
    cxgenie_customer_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Créer un index unique sur whatsapp pour permettre l'upsert
CREATE UNIQUE INDEX IF NOT EXISTS cxgenie_leads_whatsapp_unique ON public.cxgenie_leads (whatsapp) WHERE whatsapp IS NOT NULL;

ALTER TABLE public.cxgenie_leads ENABLE ROW LEVEL SECURITY;

-- Service role peut tout faire
CREATE POLICY "Allow service_role full access on cxgenie_leads"
ON public.cxgenie_leads FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Les utilisateurs authentifiés peuvent lire
CREATE POLICY "Allow authenticated read on cxgenie_leads"
ON public.cxgenie_leads FOR SELECT
TO authenticated
USING (true);

-- ==========================================
-- 3. Activer Realtime sur les tables CxGenie existantes
-- ==========================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.cxgenie_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.cxgenie_leads;

-- ==========================================
-- 4. Ajouter updated_at auto-update trigger
-- ==========================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_whatsapp_codes
    BEFORE UPDATE ON public.whatsapp_verification_codes
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_updated_at_cxgenie_leads
    BEFORE UPDATE ON public.cxgenie_leads
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_updated_at_cxgenie_sessions
    BEFORE UPDATE ON public.cxgenie_sessions
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
