import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://jlzygxfwayaynrwviush.supabase.co"
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpsenlneGZ3YXlheW5yd3ZpdXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQwNTc4NjIsImV4cCI6MjA2OTYzMzg2Mn0.6U9E2N1ISO_MZ_HAceIiphx-HsKn5a2D-AsIl7TWxIo"

import AsyncStorage from '@react-native-async-storage/async-storage';

// Create Supabase client with AsyncStorage for mobile persistence
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});

export interface Post {
  id: string;
  type: 'video' | 'image';
  url: string;
  caption: string;
  issue_type: 'environmental_hazard' | 'accident';
  latitude: number;
  longitude: number;
  location: string;
  PostVote?: { vote_type: 'up' | 'down', user_id: string }[];
}

export const getPosts = async (): Promise<Post[]> => {
  const { data, error } = await supabase
    .from('Post')
    .select('*, PostVote(*)')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching posts:', error);
    return [];
  }

  return data as Post[];
};

export const createPost = async (
  userId: string,
  type: 'video' | 'image',
  urlOrBase64: string,
  caption: string,
  issue_type: 'environmental_hazard' | 'accident',
  latitude: number,
  longitude: number,
  location: string
) => {
  let postUrl = urlOrBase64;

  if (type === 'image') {
    postUrl = await uploadImage(urlOrBase64);
  }

  const { error } = await supabase.from('Post').insert({
    user_id: userId,
    type,
    url: postUrl,
    caption,
    issue_type,
    latitude,
    longitude,
    location,
  });

  if (error) throw error;
};

export const getPostVotes = async (postId: string) => {
  const { data, error } = await supabase
    .from('PostVote')
    .select('*')
    .eq('post_id', postId);

  if (error) throw error;
  return data;
};

import { decode } from 'base64-arraybuffer';

export const uploadImage = async (base64Image: string) => {
  const fileName = `${Date.now()}.png`;
  const decodedImage = decode(base64Image);

  const { data, error } = await supabase.storage
    .from('images')
    .upload(fileName, decodedImage, {
      contentType: 'image/png',
    });

  if (error) {
    throw error;
  }

  const { data: { publicUrl } } = supabase.storage
    .from('images')
    .getPublicUrl(data.path);

  return publicUrl;
};
