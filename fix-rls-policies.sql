-- Fix Supabase RLS Policies for Image Upload and Community Feed
-- This script resolves the RLS policy violations for the Post table and storage buckets

-- ============================================================================
-- 1. CREATE IMAGES STORAGE BUCKET (if not exists)
-- ============================================================================

-- Create the images bucket for the new upload system
INSERT INTO storage.buckets (id, name, public, avif_autodetection, file_size_limit, allowed_mime_types)
VALUES ('images', 'images', true, false, 52428800, '{image/jpeg,image/png,image/webp,video/mp4,video/mov,video/quicktime}')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. STORAGE POLICIES FOR IMAGES BUCKET
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow authenticated users to upload to own folder" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to images" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete own files" ON storage.objects;

-- Policy: Allow authenticated users to upload to their own folder in images bucket
CREATE POLICY "Allow authenticated users to upload to own folder" ON storage.objects
FOR INSERT WITH CHECK (
    bucket_id = 'images'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = 'issues'
    AND (storage.foldername(name))[2] = auth.uid()::text
);

-- Policy: Allow public read access to all images
CREATE POLICY "Allow public read access to images" ON storage.objects
FOR SELECT USING (bucket_id = 'images');

-- Policy: Allow users to delete their own files
CREATE POLICY "Allow users to delete own files" ON storage.objects
FOR DELETE USING (
    bucket_id = 'images'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[2] = auth.uid()::text
);

-- ============================================================================
-- 3. POST TABLE RLS POLICIES
-- ============================================================================

-- Drop existing Post policies if they exist
DROP POLICY IF EXISTS "Enable read access for all users" ON "public"."Post";
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON "public"."Post";
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON "public"."Post";
DROP POLICY IF EXISTS "Enable delete for users based on user_id" ON "public"."Post";

-- Policy: Allow public read access to all posts
CREATE POLICY "Enable read access for all users"
    ON "public"."Post"
    FOR SELECT
    USING (true);

-- Policy: Allow authenticated users to insert posts with their own user_id
CREATE POLICY "Enable insert for authenticated users only"
    ON "public"."Post"
    FOR INSERT
    WITH CHECK (
        auth.role() = 'authenticated'
        AND auth.uid()::uuid = user_id
    );

-- Policy: Allow users to update their own posts
CREATE POLICY "Enable update for users based on user_id"
    ON "public"."Post"
    FOR UPDATE
    USING (auth.uid()::uuid = user_id)
    WITH CHECK (auth.uid()::uuid = user_id);

-- Policy: Allow users to delete their own posts
CREATE POLICY "Enable delete for users based on user_id"
    ON "public"."Post"
    FOR DELETE
    USING (auth.uid()::uuid = user_id);

-- ============================================================================
-- 4. POSTVOTE TABLE RLS POLICIES
-- ============================================================================

-- Drop existing PostVote policies if they exist
DROP POLICY IF EXISTS "Enable read access for all users" ON "public"."PostVote";
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON "public"."PostVote";
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON "public"."PostVote";
DROP POLICY IF EXISTS "Enable delete for users based on user_id" ON "public"."PostVote";

-- Policy: Allow public read access to all votes
CREATE POLICY "Enable read access for all users"
    ON "public"."PostVote"
    FOR SELECT
    USING (true);

-- Policy: Allow authenticated users to insert votes with their own user_id
CREATE POLICY "Enable insert for authenticated users only"
    ON "public"."PostVote"
    FOR INSERT
    WITH CHECK (
        auth.role() = 'authenticated'
        AND auth.uid()::uuid = user_id
    );

-- Policy: Allow users to update their own votes
CREATE POLICY "Enable update for users based on user_id"
    ON "public"."PostVote"
    FOR UPDATE
    USING (auth.uid()::uuid = user_id)
    WITH CHECK (auth.uid()::uuid = user_id);

-- Policy: Allow users to delete their own votes
CREATE POLICY "Enable delete for users based on user_id"
    ON "public"."PostVote"
    FOR DELETE
    USING (auth.uid()::uuid = user_id);

-- ============================================================================
-- 5. ENSURE RLS IS ENABLED
-- ============================================================================

-- Ensure RLS is enabled on all tables
ALTER TABLE "public"."Post" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."PostVote" ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. GRANT NECESSARY PERMISSIONS
-- ============================================================================

-- Grant necessary permissions to authenticated users for storage
GRANT ALL ON storage.objects TO authenticated;
GRANT ALL ON storage.buckets TO authenticated;

-- Grant necessary permissions for realtime subscriptions
GRANT USAGE ON SCHEMA realtime TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA realtime TO authenticated;

-- ============================================================================
-- 7. ENABLE REALTIME FOR TABLES
-- ============================================================================

-- Enable realtime for Post table (for live updates)
ALTER PUBLICATION supabase_realtime ADD TABLE "public"."Post";
ALTER PUBLICATION supabase_realtime ADD TABLE "public"."PostVote";

-- ============================================================================
-- VERIFICATION QUERIES (Run these to verify the setup)
-- ============================================================================

-- Check if policies exist
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check 
-- FROM pg_policies 
-- WHERE schemaname IN ('public', 'storage') 
-- AND tablename IN ('Post', 'PostVote', 'objects')
-- ORDER BY schemaname, tablename, policyname;

-- Check if buckets exist
-- SELECT * FROM storage.buckets WHERE id IN ('images', 'accidents');

-- Check if RLS is enabled
-- SELECT schemaname, tablename, rowsecurity, forcerowsecurity 
-- FROM pg_tables 
-- WHERE schemaname = 'public' 
-- AND tablename IN ('Post', 'PostVote');
