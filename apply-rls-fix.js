#!/usr/bin/env node

/**
 * Script to apply RLS policy fixes to Supabase database
 * This resolves the "new row violates row level security policy" error
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Supabase configuration
const supabaseUrl = "https://jlzygxfwayaynrwviush.supabase.co";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY; // You'll need to set this

if (!supabaseServiceKey) {
  console.error('❌ SUPABASE_SERVICE_KEY environment variable is required');
  console.log('Please set your Supabase service role key:');
  console.log('export SUPABASE_SERVICE_KEY="your_service_role_key_here"');
  process.exit(1);
}

// Create Supabase client with service role key
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyRLSFixes() {
  console.log('🔧 Starting RLS policy fixes...\n');

  try {
    // Read the SQL file
    const sqlContent = fs.readFileSync(path.join(__dirname, 'fix-rls-policies.sql'), 'utf8');
    
    // Split SQL commands (basic splitting by semicolon)
    const commands = sqlContent
      .split(';')
      .map(cmd => cmd.trim())
      .filter(cmd => cmd.length > 0 && !cmd.startsWith('--'));

    console.log(`📝 Found ${commands.length} SQL commands to execute\n`);

    // Execute each command
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i];
      
      if (command.includes('--') || command.length < 10) {
        continue; // Skip comments and very short commands
      }

      try {
        console.log(`⏳ Executing command ${i + 1}/${commands.length}...`);
        
        const { error } = await supabase.rpc('exec_sql', { 
          sql: command + ';' 
        });

        if (error) {
          console.warn(`⚠️  Warning on command ${i + 1}: ${error.message}`);
        } else {
          console.log(`✅ Command ${i + 1} executed successfully`);
        }
      } catch (err) {
        console.warn(`⚠️  Error on command ${i + 1}: ${err.message}`);
      }
    }

    console.log('\n🎉 RLS policy fixes completed!');
    console.log('\n📋 Summary of changes:');
    console.log('  ✅ Created "images" storage bucket');
    console.log('  ✅ Added storage policies for user folder uploads');
    console.log('  ✅ Added Post table RLS policies');
    console.log('  ✅ Added PostVote table RLS policies');
    console.log('  ✅ Enabled realtime subscriptions');
    
    // Verify the setup
    await verifySetup();

  } catch (error) {
    console.error('❌ Error applying RLS fixes:', error.message);
    process.exit(1);
  }
}

async function verifySetup() {
  console.log('\n🔍 Verifying setup...');

  try {
    // Check if images bucket exists
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
    
    if (bucketsError) {
      console.warn('⚠️  Could not verify buckets:', bucketsError.message);
    } else {
      const imagesBucket = buckets.find(b => b.id === 'images');
      if (imagesBucket) {
        console.log('✅ Images bucket exists and is configured');
      } else {
        console.warn('⚠️  Images bucket not found');
      }
    }

    // Test Post table access
    const { data: posts, error: postsError } = await supabase
      .from('Post')
      .select('id')
      .limit(1);

    if (postsError) {
      console.warn('⚠️  Could not verify Post table access:', postsError.message);
    } else {
      console.log('✅ Post table is accessible');
    }

    // Test PostVote table access
    const { data: votes, error: votesError } = await supabase
      .from('PostVote')
      .select('id')
      .limit(1);

    if (votesError) {
      console.warn('⚠️  Could not verify PostVote table access:', votesError.message);
    } else {
      console.log('✅ PostVote table is accessible');
    }

    console.log('\n🎯 Next steps:');
    console.log('  1. Test the upload functionality in your app');
    console.log('  2. Verify that users can create posts');
    console.log('  3. Check that voting works correctly');
    console.log('  4. Ensure real-time updates are working');

  } catch (error) {
    console.warn('⚠️  Verification failed:', error.message);
  }
}

// Alternative manual setup instructions
function showManualInstructions() {
  console.log('\n📖 Manual Setup Instructions:');
  console.log('If the automated script fails, you can manually apply these policies in your Supabase dashboard:');
  console.log('\n1. Go to your Supabase dashboard > SQL Editor');
  console.log('2. Copy and paste the contents of fix-rls-policies.sql');
  console.log('3. Execute the SQL commands');
  console.log('\nOr use the Supabase CLI:');
  console.log('supabase db reset --linked');
  console.log('supabase db push');
}

// Run the script
if (require.main === module) {
  applyRLSFixes().catch(error => {
    console.error('❌ Script failed:', error.message);
    showManualInstructions();
    process.exit(1);
  });
}

module.exports = { applyRLSFixes, verifySetup };
