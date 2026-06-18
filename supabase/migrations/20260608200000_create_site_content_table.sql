-- Migration: Create site_content table for custom PWA strings
CREATE TABLE IF NOT EXISTS public.site_content (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_by TEXT
);

-- Enable RLS
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

-- Allow read access to all users (anonymous and authenticated)
CREATE POLICY "Allow public read of site_content" ON public.site_content FOR SELECT TO public USING (true);

-- Allow write access to public/staff (for simplified development client operations)
CREATE POLICY "Allow public write of site_content" ON public.site_content FOR ALL TO public USING (true) WITH CHECK (true);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.site_content;
