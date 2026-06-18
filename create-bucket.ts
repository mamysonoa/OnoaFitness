import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY!);

async function run() {
  console.log("Checking buckets...");
  const { data: buckets, error: getErr } = await supabase.storage.listBuckets();
  if (getErr) {
    console.error("Error listing buckets:", getErr);
    return;
  }
  const hasAssets = buckets.find(b => b.name === 'assets');
  if (hasAssets) {
    console.log("Bucket 'assets' already exists.");
  } else {
    console.log("Creating bucket 'assets'...");
    const { data, error } = await supabase.storage.createBucket('assets', {
      public: true,
      allowedMimeTypes: ['image/*', 'video/*'],
      fileSizeLimit: 26214400 // 25MB
    });
    if (error) {
      console.error("Failed to create bucket:", error);
    } else {
      console.log("Bucket created successfully:", data);
    }
  }
}
run();
