-- Create the assets bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public) 
VALUES ('assets', 'assets', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public read access to the bucket
CREATE POLICY "Public Access" 
ON storage.objects FOR SELECT 
TO public 
USING (bucket_id = 'assets');

-- Allow authenticated users to upload files
CREATE POLICY "Auth Upload" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'assets');

-- Allow authenticated users to update their files
CREATE POLICY "Auth Update" 
ON storage.objects FOR UPDATE
TO authenticated 
USING (bucket_id = 'assets');

-- Allow authenticated users to delete files
CREATE POLICY "Auth Delete" 
ON storage.objects FOR DELETE
TO authenticated 
USING (bucket_id = 'assets');
