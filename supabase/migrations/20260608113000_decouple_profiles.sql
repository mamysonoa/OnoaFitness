-- Drop existing trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Drop the foreign key constraint that forces profiles to exist in auth.users
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- Ensure whatsapp column is unique so we can upsert properly
ALTER TABLE public.profiles ADD CONSTRAINT profiles_whatsapp_key UNIQUE (whatsapp);

-- Drop old RLS policy that relied on auth.uid()
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

-- Create new policies allowing anon access since we bypass auth.users
-- In a real production system, this could be secured further via Edge Functions or JWT
CREATE POLICY "Allow public read of profiles"
ON public.profiles FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow public insert to profiles"
ON public.profiles FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Allow public update of profiles"
ON public.profiles FOR UPDATE
TO public
USING (true);
