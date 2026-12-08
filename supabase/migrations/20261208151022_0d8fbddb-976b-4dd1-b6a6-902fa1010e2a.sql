CREATE POLICY "Public can view MonStar media"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'monstar-media');