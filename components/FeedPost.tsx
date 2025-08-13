import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '@/utils/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { useRouter } from 'expo-router';
import { useEmergencyMap } from '@/providers/EmergencyMapProvider';
import { useCity } from '@/providers/CityProvider';

interface PostVote {
  post_id: string;
  user_id: string;
  vote_type: 'up' | 'down';
}

interface FeedPostProps {
  id: string;
  type: 'video' | 'image';
  url: string;
  caption: string;
  upvotes: number;
  downvotes: number;
  userVote: 'up' | 'down' | null;
  onVoteChange: () => void;
  issue_type: 'environmental_hazard' | 'accident';
  location: string;
  latitude: number;
  longitude: number;
}

export function FeedPost({
  id,
  type,
  url,
  caption,
  upvotes,
  downvotes,
  userVote,
  onVoteChange,
  issue_type,
  location,
  latitude,
  longitude
}: FeedPostProps) {
  const { user } = useAuth();
  const router = useRouter();
  const { navigateToIncident } = useEmergencyMap();
  const { setSelectedCity } = useCity();

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!user) return;

    try {
      if (userVote === voteType) {
        // Remove vote if clicking the same button
        const { error } = await supabase
          .from('PostVote')
          .delete()
          .eq('post_id', id)
          .eq('user_id', user.id);

        if (error) throw error;
      } else {
        // If user has an existing vote, delete it first
        if (userVote) {
          const { error: deleteError } = await supabase
            .from('PostVote')
            .delete()
            .eq('post_id', id)
            .eq('user_id', user.id);

          if (deleteError) throw deleteError;
        }

        // Add a small delay to ensure delete completes
        await new Promise(resolve => setTimeout(resolve, 100));

        // Then insert the new vote
        const { error: insertError } = await supabase
          .from('PostVote')
          .insert({
            post_id: id,
            user_id: user.id,
            vote_type: voteType
          } as PostVote);

        if (insertError) throw insertError;
      }
      onVoteChange();
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  const handleViewOnMap = () => {
    // Create a Post object for the emergency map context that matches the database structure
    const postData = {
      id,
      type,
      url,
      caption,
      issue_type,
      latitude,
      longitude,
      location,
      user_id: user?.id || '',
      created_at: new Date().toISOString(),
      PostVote: [] // This matches the database structure
    };



    // Determine which city this incident belongs to based on coordinates
    const cityCoords = {
      thane: { lat: 19.2183, lng: 72.9781 },
      borivali: { lat: 19.2307, lng: 72.8567 },
      pune: { lat: 18.5204, lng: 73.8567 },
      nashik: { lat: 19.9975, lng: 73.7898 },
      kharghar: { lat: 19.0474, lng: 73.0695 },
      panvel: { lat: 19.0259, lng: 73.1172 },
    };

    // Find the closest city
    let closestCity = 'thane';
    let minDistance = Infinity;

    Object.entries(cityCoords).forEach(([city, coords]) => {
      const distance = Math.sqrt(
        Math.pow(latitude - coords.lat, 2) + Math.pow(longitude - coords.lng, 2)
      );
      if (distance < minDistance) {
        minDistance = distance;
        closestCity = city;
      }
    });

    // Set the city context to match the incident location
    setSelectedCity(closestCity);

    // Set the incident in the emergency map context
    navigateToIncident(postData);

    // Navigate to the emergency tab
    router.push('/(tabs)/emergency');
  };

  return (
    <LinearGradient
      colors={['rgba(30, 41, 59, 0.95)', 'rgba(15, 23, 42, 0.95)']}
      className="rounded-2xl overflow-hidden"
    >
      <TouchableOpacity
        onPress={() => {}} // This TouchableOpacity wraps the entire post, we'll handle actions in specific buttons
        className="p-6"
      >
        {/* Enhanced Media Display */}
        <View className="relative mb-4">
          {type === 'image' ? (
            <View className="relative">
              <Image
                source={{ uri: url }}
                className="w-full h-56 rounded-xl"
                resizeMode="cover"
              />
              <LinearGradient
                colors={['transparent', 'rgba(0, 0, 0, 0.7)']}
                className="absolute bottom-0 left-0 right-0 h-20 rounded-b-xl"
              />
            </View>
          ) : (
            <View className="w-full h-56 rounded-xl bg-gradient-to-br from-gray-800 to-gray-900 justify-center items-center relative overflow-hidden">
              <LinearGradient
                colors={['rgba(59, 130, 246, 0.3)', 'rgba(37, 99, 235, 0.1)']}
                className="absolute inset-0"
              />
              <View className="bg-blue-600/20 rounded-full p-4 mb-3">
                <Ionicons name="videocam" size={48} color="#60A5FA" />
              </View>
              <Text className="text-white font-semibold text-lg">Video Content</Text>
              <Text className="text-gray-400 text-sm mt-1">Tap to view</Text>
            </View>
          )}

          {/* Enhanced Issue Type Badge */}
          <View className="absolute top-3 left-3">
            <LinearGradient
              colors={issue_type === 'environmental_hazard'
                ? ['#10B981', '#059669']
                : ['#EF4444', '#DC2626']
              }
              className="px-4 py-2 rounded-full shadow-lg"
            >
              <View className="flex-row items-center">
                <MaterialCommunityIcons
                  name={issue_type === 'environmental_hazard' ? 'leaf' : 'car-emergency'}
                  size={16}
                  color="white"
                />
                <Text className="text-white text-sm font-bold ml-2">
                  {issue_type === 'environmental_hazard' ? 'Environmental' : 'Accident'}
                </Text>
              </View>
            </LinearGradient>
          </View>

          {/* Emergency Indicator for Accidents */}
          {issue_type === 'accident' && (
            <View className="absolute top-3 right-3">
              <View className="bg-red-600/90 rounded-full px-3 py-1">
                <Text className="text-white text-xs font-bold">EMERGENCY</Text>
              </View>
            </View>
          )}
        </View>

        {/* Enhanced Content Section */}
        <View className="mb-4">
          <Text className="text-white text-base leading-6 mb-3">{caption}</Text>

          <View className="flex-row items-center">
            <View className="bg-blue-600/20 rounded-full p-2 mr-3">
              <Ionicons name="location" size={16} color="#60A5FA" />
            </View>
            <Text className="text-gray-300 flex-1">{location}</Text>
          </View>
        </View>

        {/* Enhanced Voting Section */}
        <View className="flex-row items-center justify-between pt-4 border-t border-gray-700/30">
          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={() => handleVote('up')}
              className={`flex-row items-center mr-6 px-3 py-2 rounded-xl ${
                userVote === 'up' ? 'bg-blue-600/20' : 'bg-gray-700/30'
              }`}
            >
              <Ionicons
                name={userVote === 'up' ? 'arrow-up-circle' : 'arrow-up-circle-outline'}
                size={24}
                color={userVote === 'up' ? '#60A5FA' : '#9CA3AF'}
              />
              <Text className={`ml-2 font-medium ${
                userVote === 'up' ? 'text-blue-400' : 'text-gray-400'
              }`}>
                {upvotes}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleVote('down')}
              className={`flex-row items-center px-3 py-2 rounded-xl ${
                userVote === 'down' ? 'bg-red-600/20' : 'bg-gray-700/30'
              }`}
            >
              <Ionicons
                name={userVote === 'down' ? 'arrow-down-circle' : 'arrow-down-circle-outline'}
                size={24}
                color={userVote === 'down' ? '#EF4444' : '#9CA3AF'}
              />
              <Text className={`ml-2 font-medium ${
                userVote === 'down' ? 'text-red-400' : 'text-gray-400'
              }`}>
                {downvotes}
              </Text>
            </TouchableOpacity>
          </View>

          {/* View on Map Button - Available for all issue types */}
          <TouchableOpacity
            onPress={handleViewOnMap}
            className={`px-4 py-2 rounded-xl border ${
              issue_type === 'accident'
                ? 'bg-red-600/20 border-red-500/30'
                : 'bg-orange-600/20 border-orange-500/30'
            }`}
          >
            <View className="flex-row items-center">
              <MaterialCommunityIcons
                name={issue_type === 'accident' ? 'map-marker-alert' : 'map-marker'}
                size={16}
                color={issue_type === 'accident' ? '#EF4444' : '#F97316'}
              />
              <Text className={`font-medium ml-2 ${
                issue_type === 'accident' ? 'text-red-400' : 'text-orange-400'
              }`}>
                View on Map
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </LinearGradient>
  );
}