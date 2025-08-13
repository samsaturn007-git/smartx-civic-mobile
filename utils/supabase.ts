import { createClient } from '@supabase/supabase-js';
import { decode } from 'base64-arraybuffer';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = "https://jlzygxfwayaynrwviush.supabase.co"
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpsenlneGZ3YXlheW5yd3ZpdXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQwNTc4NjIsImV4cCI6MjA2OTYzMzg2Mn0.6U9E2N1ISO_MZ_HAceIiphx-HsKn5a2D-AsIl7TWxIo"

// Create Supabase client with AsyncStorage for mobile persistence
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});

// Constants for file handling
export const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2MB
export const MAX_VIDEO_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/mov', 'video/quicktime'];

// Enhanced interfaces
export interface Post {
  id: string;
  type: 'video' | 'image';
  url: string;
  caption: string;
  issue_type: 'environmental_hazard' | 'accident';
  latitude: number;
  longitude: number;
  location: string;
  user_id: string;
  created_at: string;
  PostVote?: { vote_type: 'up' | 'down', user_id: string }[];
}

export interface PostVote {
  id: string;
  post_id: string;
  user_id: string;
  vote_type: 'up' | 'down';
  created_at: string;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface MediaMetadata {
  fileName: string;
  fileSize: number;
  mimeType: string;
  width?: number;
  height?: number;
  duration?: number;
  gpsLatitude?: number;
  gpsLongitude?: number;
  deviceInfo?: string;
}

// Enhanced utility functions
export const validateFileType = (mimeType: string, type: 'image' | 'video'): boolean => {
  if (type === 'image') {
    return ALLOWED_IMAGE_TYPES.includes(mimeType);
  }
  return ALLOWED_VIDEO_TYPES.includes(mimeType);
};

export const validateFileSize = (size: number, type: 'image' | 'video'): boolean => {
  if (type === 'image') {
    return size <= MAX_IMAGE_SIZE;
  }
  return size <= MAX_VIDEO_SIZE;
};

export const compressImage = async (uri: string, quality: number = 0.8): Promise<string> => {
  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1080 } }], // Resize to max width of 1080px
      {
        compress: quality,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );
    return result.uri;
  } catch (error) {
    console.error('Error compressing image:', error);
    return uri; // Return original if compression fails
  }
};

export const getPosts = async (limit?: number, offset?: number): Promise<Post[]> => {
  let query = supabase
    .from('Post')
    .select('*, PostVote(*)')
    .order('created_at', { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  if (offset) {
    query = query.range(offset, offset + (limit || 10) - 1);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching posts:', error);
    return [];
  }

  return data as Post[];
};

export const getPostsWithLocation = async (
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  },
  issueType?: 'environmental_hazard' | 'accident',
  timeRange?: '24h' | '7d' | '30d'
): Promise<Post[]> => {
  let query = supabase
    .from('Post')
    .select('*, PostVote(*)')
    .not('latitude', 'is', null)
    .not('longitude', 'is', null);

  // Apply geographic bounds filter
  if (bounds) {
    query = query
      .gte('latitude', bounds.south)
      .lte('latitude', bounds.north)
      .gte('longitude', bounds.west)
      .lte('longitude', bounds.east);
  }

  // Apply issue type filter
  if (issueType) {
    query = query.eq('issue_type', issueType);
  }

  // Apply time range filter
  if (timeRange) {
    const now = new Date();
    let startDate: Date;

    switch (timeRange) {
      case '24h':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(0);
    }

    query = query.gte('created_at', startDate.toISOString());
  }

  query = query.order('created_at', { ascending: false });

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching posts with location:', error);
    return [];
  }

  return data as Post[];
};

// Enhanced upload functions
export const uploadImage = async (
  uri: string,
  userId: string,
  metadata?: MediaMetadata,
  onProgress?: (progress: UploadProgress) => void
): Promise<string> => {
  try {
    // Compress image first
    const compressedUri = await compressImage(uri);

    // Get file info
    const fileInfo = await FileSystem.getInfoAsync(compressedUri);
    if (!fileInfo.exists) {
      throw new Error('File does not exist');
    }

    // Validate file size
    if (!validateFileSize(fileInfo.size || 0, 'image')) {
      throw new Error(`Image size exceeds ${MAX_IMAGE_SIZE / (1024 * 1024)}MB limit`);
    }

    // Generate unique filename
    const timestamp = Date.now();
    const fileExt = metadata?.fileName?.split('.').pop() || 'jpg';
    const fileName = `${timestamp}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `issues/${userId}/${fileName}`;

    // Read file as base64
    const base64 = await FileSystem.readAsStringAsync(compressedUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Convert to array buffer
    const arrayBuffer = decode(base64);

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('images')
      .upload(filePath, arrayBuffer, {
        contentType: metadata?.mimeType || 'image/jpeg',
        upsert: false,
      });

    if (error) {
      // Enhanced error handling for storage issues
      if (error.message.includes('row level security') || error.message.includes('RLS')) {
        throw new Error(
          'Storage security policies need to be configured. The "images" bucket may not exist or proper upload permissions are not set.'
        );
      } else if (error.message.includes('Bucket not found')) {
        throw new Error(
          'Images storage bucket not found. Please create the "images" bucket in your Supabase dashboard.'
        );
      } else if (error.message.includes('permission denied')) {
        throw new Error(
          'Upload permission denied. Please ensure you are logged in and storage policies are configured.'
        );
      }

      throw new Error(`Upload failed: ${error.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('images')
      .getPublicUrl(data.path);

    return publicUrl;
  } catch (error) {
    console.error('Error uploading image:', error);
    throw error;
  }
};

export const uploadVideo = async (
  uri: string,
  userId: string,
  metadata?: MediaMetadata,
  onProgress?: (progress: UploadProgress) => void
): Promise<string> => {
  try {
    // Get file info
    const fileInfo = await FileSystem.getInfoAsync(uri);
    if (!fileInfo.exists) {
      throw new Error('File does not exist');
    }

    // Validate file size
    if (!validateFileSize(fileInfo.size || 0, 'video')) {
      throw new Error(`Video size exceeds ${MAX_VIDEO_SIZE / (1024 * 1024)}MB limit`);
    }

    // Generate unique filename
    const timestamp = Date.now();
    const fileExt = metadata?.fileName?.split('.').pop() || 'mp4';
    const fileName = `${timestamp}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `issues/${userId}/${fileName}`;

    // Read file as base64
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Convert to array buffer
    const arrayBuffer = decode(base64);

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('images') // Using same bucket for now, can be separated later
      .upload(filePath, arrayBuffer, {
        contentType: metadata?.mimeType || 'video/mp4',
        upsert: false,
      });

    if (error) {
      // Enhanced error handling for storage issues
      if (error.message.includes('row level security') || error.message.includes('RLS')) {
        throw new Error(
          'Storage security policies need to be configured. The "images" bucket may not exist or proper upload permissions are not set.'
        );
      } else if (error.message.includes('Bucket not found')) {
        throw new Error(
          'Images storage bucket not found. Please create the "images" bucket in your Supabase dashboard.'
        );
      } else if (error.message.includes('permission denied')) {
        throw new Error(
          'Upload permission denied. Please ensure you are logged in and storage policies are configured.'
        );
      }

      throw new Error(`Upload failed: ${error.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('images')
      .getPublicUrl(data.path);

    return publicUrl;
  } catch (error) {
    console.error('Error uploading video:', error);
    throw error;
  }
};

export const createPost = async (
  userId: string,
  type: 'video' | 'image',
  uri: string,
  caption: string,
  issue_type: 'environmental_hazard' | 'accident',
  latitude: number,
  longitude: number,
  location: string,
  metadata?: MediaMetadata,
  onProgress?: (progress: UploadProgress) => void
): Promise<string> => {
  try {
    let mediaUrl: string;

    if (type === 'image') {
      mediaUrl = await uploadImage(uri, userId, metadata, onProgress);
    } else {
      mediaUrl = await uploadVideo(uri, userId, metadata, onProgress);
    }

    const { data, error } = await supabase.from('Post').insert({
      user_id: userId,
      type,
      url: mediaUrl,
      caption,
      issue_type,
      latitude,
      longitude,
      location,
    }).select().single();

    if (error) {
      // Enhanced error handling for RLS issues
      if (error.message.includes('row level security') || error.message.includes('RLS')) {
        throw new Error(
          'Database security policies need to be configured. Please contact your administrator or run the RLS setup process.'
        );
      } else if (error.message.includes('permission denied')) {
        throw new Error(
          'Permission denied. Please ensure you are logged in and have the necessary permissions.'
        );
      } else if (error.message.includes('violates')) {
        throw new Error(
          'Data validation failed. Please check that all required fields are provided and valid.'
        );
      }

      throw new Error(`Failed to create post: ${error.message}`);
    }

    return data.id;
  } catch (error) {
    console.error('Error creating post:', error);
    throw error;
  }
};

// Real-time subscriptions
export const subscribeToNewPosts = (
  callback: (post: Post) => void,
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  }
) => {
  const subscription = supabase
    .channel('posts')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'Post',
      },
      async (payload) => {
        const newPost = payload.new as Post;

        // Apply geographic filter if bounds are provided
        if (bounds) {
          if (
            newPost.latitude < bounds.south ||
            newPost.latitude > bounds.north ||
            newPost.longitude < bounds.west ||
            newPost.longitude > bounds.east
          ) {
            return; // Skip posts outside bounds
          }
        }

        // Fetch complete post data with votes
        const { data } = await supabase
          .from('Post')
          .select('*, PostVote(*)')
          .eq('id', newPost.id)
          .single();

        if (data) {
          callback(data as Post);
        }
      }
    )
    .subscribe();

  return subscription;
};

export const subscribeToPostVotes = (
  postId: string,
  callback: (votes: PostVote[]) => void
) => {
  const subscription = supabase
    .channel(`post_votes_${postId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'PostVote',
        filter: `post_id=eq.${postId}`,
      },
      async () => {
        // Fetch updated votes
        const { data } = await supabase
          .from('PostVote')
          .select('*')
          .eq('post_id', postId);

        if (data) {
          callback(data as PostVote[]);
        }
      }
    )
    .subscribe();

  return subscription;
};

// Voting functions
export const voteOnPost = async (
  postId: string,
  userId: string,
  voteType: 'up' | 'down'
): Promise<void> => {
  try {
    // First, check if user has already voted
    const { data: existingVote } = await supabase
      .from('PostVote')
      .select('*')
      .eq('post_id', postId)
      .eq('user_id', userId)
      .single();

    if (existingVote) {
      if (existingVote.vote_type === voteType) {
        // Remove vote if clicking the same button
        const { error } = await supabase
          .from('PostVote')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', userId);

        if (error) throw error;
      } else {
        // Update vote type
        const { error } = await supabase
          .from('PostVote')
          .update({ vote_type: voteType })
          .eq('post_id', postId)
          .eq('user_id', userId);

        if (error) throw error;
      }
    } else {
      // Create new vote
      const { error } = await supabase
        .from('PostVote')
        .insert({
          post_id: postId,
          user_id: userId,
          vote_type: voteType,
        });

      if (error) throw error;
    }
  } catch (error) {
    console.error('Error voting on post:', error);
    throw error;
  }
};

export const getPostVotes = async (postId: string): Promise<PostVote[]> => {
  const { data, error } = await supabase
    .from('PostVote')
    .select('*')
    .eq('post_id', postId);

  if (error) {
    console.error('Error fetching post votes:', error);
    return [];
  }

  return data as PostVote[];
};

// Utility functions for vote counts
export const getVoteCounts = (post: Post): {
  upvotes: number;
  downvotes: number;
  userVote: 'up' | 'down' | null;
} => {
  const votes = post.PostVote || [];
  const upvotes = votes.filter(v => v.vote_type === 'up').length;
  const downvotes = votes.filter(v => v.vote_type === 'down').length;

  // Note: userVote would need to be determined by the calling component
  // since it requires the current user's ID
  return { upvotes, downvotes, userVote: null };
};

// Diagnostic function to check RLS setup
export const diagnoseRLSSetup = async (): Promise<{
  imagesBucketExists: boolean;
  postTableAccessible: boolean;
  postVoteTableAccessible: boolean;
  userAuthenticated: boolean;
  userId: string | null;
  errors: string[];
}> => {
  const errors: string[] = [];
  let imagesBucketExists = false;
  let postTableAccessible = false;
  let postVoteTableAccessible = false;
  let userAuthenticated = false;
  let userId: string | null = null;

  try {
    // Check user authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) {
      errors.push(`Authentication error: ${authError.message}`);
    } else if (user) {
      userAuthenticated = true;
      userId = user.id;
    } else {
      errors.push('User not authenticated');
    }

    // Check images bucket
    try {
      const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
      if (bucketsError) {
        errors.push(`Storage error: ${bucketsError.message}`);
      } else {
        imagesBucketExists = buckets?.some(bucket => bucket.id === 'images') || false;
        if (!imagesBucketExists) {
          errors.push('Images storage bucket not found');
        }
      }
    } catch (err) {
      errors.push(`Storage check failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }

    // Check Post table access
    try {
      const { data, error: postError } = await supabase
        .from('Post')
        .select('id')
        .limit(1);

      if (postError) {
        errors.push(`Post table error: ${postError.message}`);
      } else {
        postTableAccessible = true;
      }
    } catch (err) {
      errors.push(`Post table check failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }

    // Check PostVote table access
    try {
      const { data, error: voteError } = await supabase
        .from('PostVote')
        .select('id')
        .limit(1);

      if (voteError) {
        errors.push(`PostVote table error: ${voteError.message}`);
      } else {
        postVoteTableAccessible = true;
      }
    } catch (err) {
      errors.push(`PostVote table check failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }

  } catch (err) {
    errors.push(`Diagnostic failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
  }

  return {
    imagesBucketExists,
    postTableAccessible,
    postVoteTableAccessible,
    userAuthenticated,
    userId,
    errors
  };
};
