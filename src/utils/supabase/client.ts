import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = ((import.meta as any).env?.VITE_SUPABASE_URL as string) || (process.env?.NEXT_PUBLIC_SUPABASE_URL as string);
const supabaseKey = ((import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string) || (process.env?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string);

export const createClient = () =>
  createBrowserClient(
    supabaseUrl!,
    supabaseKey!,
  );

export const supabase = createClient();
