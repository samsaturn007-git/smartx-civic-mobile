# 🔧 Supabase RLS Setup Guide

This guide will help you resolve the "new row violates row level security policy" error by setting up proper Row Level Security (RLS) policies for the image upload and community feed functionality.

## 🚨 Problem Diagnosis

The error occurs because:
1. **Missing Post table policies** - Users can't insert posts due to missing RLS policies
2. **Storage bucket issues** - The "images" bucket doesn't exist or lacks proper policies
3. **Missing PostVote policies** - Voting functionality is blocked by RLS

## 🛠️ Solution: Manual RLS Setup

### Step 1: Access Supabase Dashboard

1. Go to [supabase.com](https://supabase.com) and sign in
2. Navigate to your project dashboard
3. Go to **SQL Editor** in the left sidebar

### Step 2: Create Images Storage Bucket

```sql
-- Create the images bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, avif_autodetection, file_size_limit, allowed_mime_types)
VALUES ('images', 'images', true, false, 52428800, '{image/jpeg,image/png,image/webp,video/mp4,video/mov,video/quicktime}')
ON CONFLICT (id) DO NOTHING;
```

### Step 3: Set Up Storage Policies

```sql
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
```

### Step 4: Set Up Post Table Policies

```sql
-- Ensure RLS is enabled on Post table
ALTER TABLE "public"."Post" ENABLE ROW LEVEL SECURITY;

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
```

### Step 5: Set Up PostVote Table Policies

```sql
-- Ensure RLS is enabled on PostVote table
ALTER TABLE "public"."PostVote" ENABLE ROW LEVEL SECURITY;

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
```

### Step 6: Enable Realtime (Optional)

```sql
-- Enable realtime for Post table (for live updates)
ALTER PUBLICATION supabase_realtime ADD TABLE "public"."Post";
ALTER PUBLICATION supabase_realtime ADD TABLE "public"."PostVote";
```

## ✅ Verification

After running the above SQL commands, verify the setup:

### Check Storage Bucket
1. Go to **Storage** in your Supabase dashboard
2. Verify that the "images" bucket exists
3. Check that it's set to public

### Check Policies
1. Go to **Authentication** > **Policies**
2. Verify that policies exist for:
   - `Post` table (4 policies)
   - `PostVote` table (4 policies)
3. Go to **Storage** > **Policies**
4. Verify that policies exist for the `objects` table (3 policies)

### Test Upload
1. Try uploading an image through your app
2. The upload should now work without RLS errors

## 🔒 Security Explanation

The policies ensure:

- **Users can only upload to their own folder**: `issues/{user_id}/`
- **Users can only create posts with their own user_id**: Prevents impersonation
- **Public read access**: Anyone can view community posts and images
- **Users can only modify their own content**: Edit/delete restrictions
- **Authenticated access required**: Only logged-in users can create content

## 🚨 Troubleshooting

### If you still get RLS errors:

1. **Check user authentication**: Ensure `auth.uid()` returns a valid UUID
2. **Verify table structure**: Ensure `user_id` columns exist and are UUIDs
3. **Check bucket name**: Ensure you're uploading to the "images" bucket
4. **Folder structure**: Ensure uploads follow `issues/{user_id}/filename` pattern

### Common Issues:

- **"Bucket not found"**: Create the images bucket manually in Storage
- **"Permission denied"**: Check that RLS policies are created correctly
- **"Invalid user_id"**: Ensure the user is properly authenticated

## 📞 Need Help?

If you continue to experience issues:
1. Check the Supabase logs in your dashboard
2. Verify your authentication setup
3. Ensure all table schemas match the expected structure
4. Contact your database administrator if needed

## 🎯 Next Steps

After successful setup:
1. Test image upload functionality
2. Verify community feed displays posts
3. Test voting functionality
4. Check real-time updates on the map
5. Ensure proper error handling in your app
