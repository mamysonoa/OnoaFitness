-- Migration: Auth Pivot (Native Supabase Auth)
-- Date: 2026-06-10

-- 1. Nettoyage des données existantes (pour éviter les conflits de clés étrangères)
DELETE FROM public.push_subscriptions;
DELETE FROM public.notifications;
DELETE FROM public.client_passes;
DELETE FROM public.profiles;

-- 2. Configuration de la table profiles
ALTER TABLE public.profiles ALTER COLUMN id DROP DEFAULT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'profiles_id_fkey'
    ) THEN
        ALTER TABLE public.profiles ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 3. Trigger pour créer automatiquement un profil à l'inscription
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Refonte des policies RLS

-- PROFILES
DROP POLICY IF EXISTS "Allow anon read of profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow anon insert to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow service_role to update profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow service_role delete profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow public read of profiles" ON public.profiles;

CREATE POLICY "Profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Service role can update profiles" ON public.profiles
  FOR UPDATE TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role can delete profiles" ON public.profiles
  FOR DELETE TO service_role USING (true);

-- SITE_CONTENT
DROP POLICY IF EXISTS "Allow admin write of site_content" ON public.site_content;
DROP POLICY IF EXISTS "Allow public read of site_content" ON public.site_content;

CREATE POLICY "Site content is viewable by everyone" ON public.site_content
  FOR SELECT USING (true);
CREATE POLICY "Admins can write site_content" ON public.site_content
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));
CREATE POLICY "Service role can write site_content" ON public.site_content
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- NOTIFICATIONS
DROP POLICY IF EXISTS "service_role full access on notifications" ON public.notifications;
DROP POLICY IF EXISTS "Authenticated users can insert own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;

CREATE POLICY "service_role full access on notifications" ON public.notifications
  FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- PUSH_SUBSCRIPTIONS
DROP POLICY IF EXISTS "Users manage own push subscriptions" ON public.push_subscriptions;

CREATE POLICY "Users manage own push subscriptions" ON public.push_subscriptions
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Service role manages push subscriptions" ON public.push_subscriptions
  FOR ALL TO service_role USING (true) WITH CHECK (true);
