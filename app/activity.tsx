import React from 'react';
import { SafeAreaView, FlatList, View, Text, Image } from 'react-native';
import { useAuth } from '@/providers/AuthProvider';
import ReusableHeader from '@/components/ReusableHeader';
import { supabase } from '@/utils/supabase';

interface User {
  id: string;
  username: string;
}

interface ActivityItem {
  User: User;
  text?: string;
  created_at: string;
}

export default function Activity() {
  const { user } = useAuth();
  const [activity, setActivity] = React.useState<ActivityItem[]>([]);

  React.useEffect(() => {
    getComments();
  }, []);
  
  const getComments = async () => {
    const { data, error } = await supabase
      .from('Comment')
      .select('*, User(*)')
      .eq('video_user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);
    if (error) return console.log(error);
    getLikes(data || []);
  }

  const getLikes = async (comments: ActivityItem[]) => {
    const { data, error } = await supabase
      .from('Like')
      .select('*, User(*)')
      .eq('video_user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);
    if (error) return console.log(error);
    setActivity(comments.concat(data || []));
  }

  return (
    <SafeAreaView className='flex-1 top-5'>
      <ReusableHeader title='Activity' goBack />
      <FlatList
        data={activity}
        renderItem={({ item }) => (
          <View className='flex-row gap-2 m-2'>
            <Image
              source={{ uri: `${process.env.EXPO_PUBLIC_BUCKET}/avatars/${item.User?.id}/avatar.jpg` }}
              className='w-12 h-12 rounded-full bg-black'
            />
            <View>
              <Text className='font-bold text-base'>{item.User.username}</Text>
              <Text>{item.text || 'Liked your video'}</Text>
              <Text className='text-gray-500 text-xs'>{item.created_at}</Text>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}