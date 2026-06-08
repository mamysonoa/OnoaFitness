import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL as string || "https://ihzvgrjqyyufrjtsiprb.supabase.co";
const supabaseKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImloenZncmpxeXl1ZnJqdHNpcHJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3MDkxMDAsImV4cCI6MjA5NTI4NTEwMH0.ErvnR5nwq1VUGn1_VsHitCnA5DNTYM0DPuny5bI7c88";

export const createClient = () =>
  createBrowserClient(
    supabaseUrl!,
    supabaseKey!,
  );

export const supabase = createClient();
