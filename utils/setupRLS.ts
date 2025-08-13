/**
 * Supabase RLS Setup Utility
 * This file contains functions to set up Row Level Security policies
 * for the image upload and community feed functionality
 */

import { supabase } from './supabase';

export interface RLSSetupResult {
  success: boolean;
  message: string;
  errors?: string[];
}

/**
 * Creates the images storage bucket if it doesn't exist
 */
export async function createImagesBucket(): Promise<RLSSetupResult> {
  try {
    // Check if bucket already exists
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();
    
    if (listError) {
      return {
        success: false,
        message: 'Failed to list buckets',
        errors: [listError.message]
      };
    }

    const imagesBucket = buckets?.find(bucket => bucket.id === 'images');
    
    if (imagesBucket) {
      return {
        success: true,
        message: 'Images bucket already exists'
      };
    }

    // Create the bucket
    const { data, error } = await supabase.storage.createBucket('images', {
      public: true,
      allowedMimeTypes: [
        'image/jpeg',
        'image/png', 
        'image/webp',
        'video/mp4',
        'video/mov',
        'video/quicktime'
      ],
      fileSizeLimit: 52428800 // 50MB
    });

    if (error) {
      return {
        success: false,
        message: 'Failed to create images bucket',
        errors: [error.message]
      };
    }

    return {
      success: true,
      message: 'Images bucket created successfully'
    };

  } catch (error) {
    return {
      success: false,
      message: 'Unexpected error creating bucket',
      errors: [error instanceof Error ? error.message : 'Unknown error']
    };
  }
}

/**
 * Sets up storage policies for the images bucket
 */
export async function setupStoragePolicies(): Promise<RLSSetupResult> {
  const policies = [
    {
      name: 'Allow authenticated users to upload to own folder',
      sql: `
        CREATE POLICY "Allow authenticated users to upload to own folder" ON storage.objects
        FOR INSERT WITH CHECK (
          bucket_id = 'images'
          AND auth.role() = 'authenticated'
          AND (storage.foldername(name))[1] = 'issues'
          AND (storage.foldername(name))[2] = auth.uid()::text
        );
      `
    },
    {
      name: 'Allow public read access to images',
      sql: `
        CREATE POLICY "Allow public read access to images" ON storage.objects
        FOR SELECT USING (bucket_id = 'images');
      `
    },
    {
      name: 'Allow users to delete own files',
      sql: `
        CREATE POLICY "Allow users to delete own files" ON storage.objects
        FOR DELETE USING (
          bucket_id = 'images'
          AND auth.role() = 'authenticated'
          AND (storage.foldername(name))[2] = auth.uid()::text
        );
      `
    }
  ];

  const errors: string[] = [];

  for (const policy of policies) {
    try {
      // Drop existing policy first
      await supabase.rpc('exec_sql', {
        sql: `DROP POLICY IF EXISTS "${policy.name}" ON storage.objects;`
      });

      // Create new policy
      const { error } = await supabase.rpc('exec_sql', { sql: policy.sql });
      
      if (error) {
        errors.push(`Failed to create policy "${policy.name}": ${error.message}`);
      }
    } catch (err) {
      errors.push(`Error setting up policy "${policy.name}": ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }

  return {
    success: errors.length === 0,
    message: errors.length === 0 ? 'Storage policies set up successfully' : 'Some storage policies failed',
    errors: errors.length > 0 ? errors : undefined
  };
}

/**
 * Sets up RLS policies for the Post table
 */
export async function setupPostPolicies(): Promise<RLSSetupResult> {
  const policies = [
    {
      name: 'Enable read access for all users',
      table: 'Post',
      sql: `
        CREATE POLICY "Enable read access for all users"
        ON "public"."Post"
        FOR SELECT
        USING (true);
      `
    },
    {
      name: 'Enable insert for authenticated users only',
      table: 'Post',
      sql: `
        CREATE POLICY "Enable insert for authenticated users only"
        ON "public"."Post"
        FOR INSERT
        WITH CHECK (
          auth.role() = 'authenticated'
          AND auth.uid()::uuid = user_id
        );
      `
    },
    {
      name: 'Enable update for users based on user_id',
      table: 'Post',
      sql: `
        CREATE POLICY "Enable update for users based on user_id"
        ON "public"."Post"
        FOR UPDATE
        USING (auth.uid()::uuid = user_id)
        WITH CHECK (auth.uid()::uuid = user_id);
      `
    },
    {
      name: 'Enable delete for users based on user_id',
      table: 'Post',
      sql: `
        CREATE POLICY "Enable delete for users based on user_id"
        ON "public"."Post"
        FOR DELETE
        USING (auth.uid()::uuid = user_id);
      `
    }
  ];

  const errors: string[] = [];

  // Ensure RLS is enabled
  try {
    await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE "public"."Post" ENABLE ROW LEVEL SECURITY;'
    });
  } catch (err) {
    // RLS might already be enabled, so we can ignore this error
  }

  for (const policy of policies) {
    try {
      // Drop existing policy first
      await supabase.rpc('exec_sql', {
        sql: `DROP POLICY IF EXISTS "${policy.name}" ON "public"."${policy.table}";`
      });

      // Create new policy
      const { error } = await supabase.rpc('exec_sql', { sql: policy.sql });
      
      if (error) {
        errors.push(`Failed to create policy "${policy.name}": ${error.message}`);
      }
    } catch (err) {
      errors.push(`Error setting up policy "${policy.name}": ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }

  return {
    success: errors.length === 0,
    message: errors.length === 0 ? 'Post table policies set up successfully' : 'Some Post policies failed',
    errors: errors.length > 0 ? errors : undefined
  };
}

/**
 * Sets up RLS policies for the PostVote table
 */
export async function setupPostVotePolicies(): Promise<RLSSetupResult> {
  const policies = [
    {
      name: 'Enable read access for all users',
      table: 'PostVote',
      sql: `
        CREATE POLICY "Enable read access for all users"
        ON "public"."PostVote"
        FOR SELECT
        USING (true);
      `
    },
    {
      name: 'Enable insert for authenticated users only',
      table: 'PostVote',
      sql: `
        CREATE POLICY "Enable insert for authenticated users only"
        ON "public"."PostVote"
        FOR INSERT
        WITH CHECK (
          auth.role() = 'authenticated'
          AND auth.uid()::uuid = user_id
        );
      `
    },
    {
      name: 'Enable update for users based on user_id',
      table: 'PostVote',
      sql: `
        CREATE POLICY "Enable update for users based on user_id"
        ON "public"."PostVote"
        FOR UPDATE
        USING (auth.uid()::uuid = user_id)
        WITH CHECK (auth.uid()::uuid = user_id);
      `
    },
    {
      name: 'Enable delete for users based on user_id',
      table: 'PostVote',
      sql: `
        CREATE POLICY "Enable delete for users based on user_id"
        ON "public"."PostVote"
        FOR DELETE
        USING (auth.uid()::uuid = user_id);
      `
    }
  ];

  const errors: string[] = [];

  // Ensure RLS is enabled
  try {
    await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE "public"."PostVote" ENABLE ROW LEVEL SECURITY;'
    });
  } catch (err) {
    // RLS might already be enabled, so we can ignore this error
  }

  for (const policy of policies) {
    try {
      // Drop existing policy first
      await supabase.rpc('exec_sql', {
        sql: `DROP POLICY IF EXISTS "${policy.name}" ON "public"."${policy.table}";`
      });

      // Create new policy
      const { error } = await supabase.rpc('exec_sql', { sql: policy.sql });
      
      if (error) {
        errors.push(`Failed to create policy "${policy.name}": ${error.message}`);
      }
    } catch (err) {
      errors.push(`Error setting up policy "${policy.name}": ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }

  return {
    success: errors.length === 0,
    message: errors.length === 0 ? 'PostVote table policies set up successfully' : 'Some PostVote policies failed',
    errors: errors.length > 0 ? errors : undefined
  };
}

/**
 * Main function to set up all RLS policies
 */
export async function setupAllRLSPolicies(): Promise<RLSSetupResult> {
  console.log('🔧 Setting up RLS policies...');

  const results = await Promise.all([
    createImagesBucket(),
    setupStoragePolicies(),
    setupPostPolicies(),
    setupPostVotePolicies()
  ]);

  const allErrors: string[] = [];
  const messages: string[] = [];

  results.forEach((result, index) => {
    const step = ['Bucket creation', 'Storage policies', 'Post policies', 'PostVote policies'][index];
    
    if (result.success) {
      console.log(`✅ ${step}: ${result.message}`);
      messages.push(`${step}: ${result.message}`);
    } else {
      console.error(`❌ ${step}: ${result.message}`);
      messages.push(`${step}: ${result.message}`);
      if (result.errors) {
        allErrors.push(...result.errors);
      }
    }
  });

  const overallSuccess = results.every(r => r.success);

  return {
    success: overallSuccess,
    message: overallSuccess 
      ? 'All RLS policies set up successfully!' 
      : 'Some RLS policies failed to set up',
    errors: allErrors.length > 0 ? allErrors : undefined
  };
}
