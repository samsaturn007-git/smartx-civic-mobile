import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, TouchableOpacity, Image, TextInput, ScrollView, Platform, Animated, RefreshControl } from 'react-native';
import ReusableHeader from '@/components/ReusableHeader';
import { useAuth } from '@/providers/AuthProvider';
import { useCity } from '@/providers/CityProvider';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as Location from 'expo-location';

import {
  supabase,
  getPosts,
  createPost,
  Post,
  subscribeToNewPosts,
  validateFileType,
  validateFileSize,
  MediaMetadata,
  UploadProgress,
  MAX_IMAGE_SIZE,
  MAX_VIDEO_SIZE
} from '@/utils/supabase';
import { FeedPost } from '@/components/FeedPost';
import { useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

type IssueType = 'environmental_hazard' | 'accident';
type SortOption = 'upvotes' | 'downvotes' | 'newest';
type VoteType = 'up' | 'down' | null;

interface LocationState {
  latitude: number;
  longitude: number;
  address: string;
  accuracy?: number | undefined;
}

interface VoteCounts {
  upvotes: number;
  downvotes: number;
  userVote: VoteType;
}

export default function FeedbackScreen() {
  const { selectedPostId } = useLocalSearchParams<{ selectedPostId: string }>();
  const scrollViewRef = useRef<ScrollView>(null);
  const postRefs = useRef<{ [key: string]: View | null }>({});

  const { user } = useAuth();
  const [media, setMedia] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'video' | 'image'>('image');
  const [caption, setCaption] = useState('');
  const [issueType, setIssueType] = useState<IssueType>('environmental_hazard');
  const [location, setLocation] = useState<LocationState | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({ loaded: 0, total: 0, percentage: 0 });
  const [posts, setPosts] = useState<Post[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('upvotes');
  const [filterType, setFilterType] = useState<'all' | 'environmental_hazard' | 'accident'>('all');
  const [mediaMetadata, setMediaMetadata] = useState<MediaMetadata | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    loadPosts();

    // Initialize animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Set up real-time subscription for new posts
    const subscription = subscribeToNewPosts((newPost) => {
      setPosts(prevPosts => {
        // Check if post already exists to prevent duplicates
        const exists = prevPosts.some(p => p.id === newPost.id);
        if (!exists) {
          console.log('New post received:', newPost.caption);
          return [newPost, ...prevPosts];
        }
        return prevPosts;
      });
    });

    // Cleanup subscription on unmount
    return () => {
      if (subscription) {
        supabase.removeChannel(subscription);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedPostId && posts.length > 0) {
      const selectedPost = postRefs.current[selectedPostId];
      if (selectedPost && scrollViewRef.current) {
        setTimeout(() => {
          selectedPost.measure((_x, _y, _width, _height, _pageX, pageY) => {
            scrollViewRef.current?.scrollTo({
              y: pageY - 100,
              animated: true
            });
          });
        }, 500);
      }
    }
  }, [selectedPostId, posts]);

  const loadPosts = async () => {
    try {
      const fetchedPosts = await getPosts();
      setPosts(fetchedPosts);
    } catch (error) {
      console.error('Error loading posts:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPosts();
    setRefreshing(false);
  };

  // Helper functions for sorting and vote counting (moved before useMemo)
  const getVoteCounts = (post: Post): VoteCounts => {
    const votes = post.PostVote || [];
    const upvotes = votes.filter(v => v.vote_type === 'up').length;
    const downvotes = votes.filter(v => v.vote_type === 'down').length;
    const userVote = user ? (votes.find(v => v.user_id === user.id)?.vote_type as VoteType) || null : null;
    return { upvotes, downvotes, userVote };
  };

  const sortPosts = (postsToSort: Post[]): Post[] => {
    return [...postsToSort].sort((a, b) => {
      const aVotes = getVoteCounts(a);
      const bVotes = getVoteCounts(b);

      switch (sortBy) {
        case 'upvotes':
          return bVotes.upvotes - aVotes.upvotes;
        case 'downvotes':
          return bVotes.downvotes - aVotes.downvotes;
        case 'newest':
          return parseInt(b.id) - parseInt(a.id);
        default:
          return 0;
      }
    });
  };

  // Memoized filtered posts with deduplication
  const filteredPosts = useMemo(() => {
    // First, deduplicate posts by ID to prevent key conflicts
    const uniquePosts = posts.reduce((acc, post) => {
      if (!acc.find(p => p.id === post.id)) {
        acc.push(post);
      }
      return acc;
    }, [] as Post[]);

    // Then apply filtering
    let filtered = uniquePosts;
    if (filterType !== 'all') {
      filtered = uniquePosts.filter(post => post.issue_type === filterType);
    }

    return sortPosts(filtered);
  }, [posts, filterType, sortBy]);

  const getIssueStats = () => {
    const total = filteredPosts.length;
    const environmental = filteredPosts.filter(p => p.issue_type === 'environmental_hazard').length;
    const accidents = filteredPosts.filter(p => p.issue_type === 'accident').length;
    return { total, environmental, accidents };
  };

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        alert('Location permission is required to post issues.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation
      });

      const [address] = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      const locationString = [
        address.street,
        address.city,
        address.region,
        address.country,
      ]
        .filter(Boolean)
        .join(', ');

      setLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        address: locationString,
        accuracy: location.coords.accuracy || undefined
      });

      if (location.coords.accuracy) {
        alert(`Location accuracy: ${Math.round(location.coords.accuracy)} meters`);
      }
    } catch (error) {
      console.error('Error getting location:', error);
      alert('Failed to get location. Please try again.');
    }
  };

  const validateAndSetMedia = async (asset: any) => {
    try {
      setValidationError(null);

      // Get file info
      const fileInfo = await FileSystem.getInfoAsync(asset.uri);
      if (!fileInfo.exists) {
        throw new Error('Selected file does not exist');
      }

      const fileSize = fileInfo.size || 0;
      const mimeType = asset.mimeType || (asset.type === 'video' ? 'video/mp4' : 'image/jpeg');
      const mediaType = asset.type === 'video' ? 'video' : 'image';

      // Validate file type
      if (!validateFileType(mimeType, mediaType)) {
        throw new Error(`Unsupported file type: ${mimeType}`);
      }

      // Validate file size
      if (!validateFileSize(fileSize, mediaType)) {
        const maxSize = mediaType === 'image' ? MAX_IMAGE_SIZE : MAX_VIDEO_SIZE;
        throw new Error(`File size (${(fileSize / (1024 * 1024)).toFixed(1)}MB) exceeds ${(maxSize / (1024 * 1024))}MB limit`);
      }

      // Create metadata object
      const metadata: MediaMetadata = {
        fileName: asset.fileName || `${Date.now()}.${mediaType === 'image' ? 'jpg' : 'mp4'}`,
        fileSize,
        mimeType,
        width: asset.width,
        height: asset.height,
        duration: asset.duration,
        gpsLatitude: asset.exif?.GPSLatitude,
        gpsLongitude: asset.exif?.GPSLongitude,
        deviceInfo: `${Platform.OS} ${Platform.Version}`,
      };

      setMedia(asset.uri);
      setMediaType(mediaType);
      setMediaMetadata(metadata);

      // Handle GPS data from EXIF if available
      if (asset.exif?.GPSLatitude && asset.exif?.GPSLongitude) {
        try {
          const [address] = await Location.reverseGeocodeAsync({
            latitude: asset.exif.GPSLatitude,
            longitude: asset.exif.GPSLongitude,
          });

          const locationString = [
            address.street,
            address.city,
            address.region,
            address.country,
          ]
            .filter(Boolean)
            .join(', ');

          setLocation({
            latitude: asset.exif.GPSLatitude,
            longitude: asset.exif.GPSLongitude,
            address: locationString,
          });
        } catch (error) {
          console.warn('Failed to reverse geocode EXIF location:', error);
          getCurrentLocation();
        }
      } else {
        getCurrentLocation();
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setValidationError(errorMessage);
      alert(errorMessage);
    }
  };

  const pickMedia = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== 'granted') {
        alert('Sorry, we need media library permissions to upload content.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8, // Reduce quality for smaller file sizes
        exif: true
      });

      if (!result.canceled) {
        await validateAndSetMedia(result.assets[0]);
      }
    } catch (error) {
      console.error('Error picking media:', error);
      alert('Error accessing media library.');
    }
  };

  const takeMedia = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();

      if (status !== 'granted') {
        alert('Sorry, we need camera permissions to capture media.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8, // Reduce quality for smaller file sizes
        exif: true
      });

      if (!result.canceled) {
        await validateAndSetMedia(result.assets[0]);
      }
    } catch (error) {
      console.error('Error taking media:', error);
      alert('Error accessing camera.');
    }
  };

  const uploadMedia = async () => {
    if (!media || !user || !location || !mediaMetadata) {
      if (!location) {
        alert('Please add location before posting.');
      } else if (!mediaMetadata) {
        alert('Media validation failed. Please select media again.');
      }
      return;
    }

    if (validationError) {
      alert(`Cannot upload: ${validationError}`);
      return;
    }

    setUploading(true);
    setUploadProgress({ loaded: 0, total: 0, percentage: 0 });

    try {
      // Progress callback
      const onProgress = (progress: UploadProgress) => {
        setUploadProgress(progress);
      };

      // Use the enhanced createPost function
      const postId = await createPost(
        user.id,
        mediaType,
        media,
        caption,
        issueType,
        location.latitude,
        location.longitude,
        location.address,
        mediaMetadata,
        onProgress
      );

      // Success feedback
      alert('Content uploaded successfully!');

      // Reset form
      setMedia(null);
      setCaption('');
      setLocation(null);
      setMediaMetadata(null);
      setValidationError(null);
      setUploadProgress({ loaded: 0, total: 0, percentage: 0 });

      // Refresh posts (real-time subscription should also update)
      await loadPosts();

      console.log('Post created with ID:', postId);
    } catch (error) {
      console.error('Error uploading content:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      alert(`Upload failed: ${errorMessage}`);
    } finally {
      setUploading(false);
    }
  };





  const stats = getIssueStats();

  return (
    <View className="flex-1 bg-gray-900">
      <LinearGradient
        colors={['rgba(37, 99, 235, 0.3)', 'rgba(16, 185, 129, 0.2)', 'rgba(0, 0, 0, 0)']}
        style={{ position: 'absolute', width: '100%', height: 500 }}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />

      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }, { scale: scaleAnim }]
        }}
        className="flex-1"
      >
        <ScrollView
          ref={scrollViewRef}
          className="flex-1"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#60A5FA"
              colors={['#60A5FA']}
            />
          }
        >
          <View className='absolute top-12 left-0 right-0 z-10 px-4'>
            <ReusableHeader title="Community Issues" />
          </View>

          <SafeAreaView className='flex-1 px-5 pt-16'>
            {/* Enhanced Stats Section */}
            <LinearGradient
              colors={['rgba(30, 41, 59, 0.95)', 'rgba(15, 23, 42, 0.95)']}
              className="rounded-2xl p-6 mb-6 shadow-2xl shadow-blue-500/20 border border-gray-700/30"
            >
              <View className="flex-row items-center mb-4">
                <MaterialCommunityIcons name="chart-line" size={28} color="#60A5FA" />
                <View className="ml-3">
                  <Text className="text-white text-xl font-bold">Issue Overview</Text>
                  <Text className="text-gray-400 text-sm">Community reports summary</Text>
                </View>
              </View>

              <View className="flex-row justify-between">
                <View className="items-center flex-1">
                  <View className="bg-blue-600/20 rounded-full p-3 mb-2">
                    <MaterialCommunityIcons name="alert-circle" size={24} color="#60A5FA" />
                  </View>
                  <Text className="text-2xl font-bold text-white">{stats.total}</Text>
                  <Text className="text-gray-400 text-sm">Total Issues</Text>
                </View>

                <View className="items-center flex-1">
                  <View className="bg-green-600/20 rounded-full p-3 mb-2">
                    <MaterialCommunityIcons name="leaf" size={24} color="#10B981" />
                  </View>
                  <Text className="text-2xl font-bold text-green-400">{stats.environmental}</Text>
                  <Text className="text-gray-400 text-sm">Environmental</Text>
                </View>

                <View className="items-center flex-1">
                  <View className="bg-red-600/20 rounded-full p-3 mb-2">
                    <MaterialCommunityIcons name="car-emergency" size={24} color="#EF4444" />
                  </View>
                  <Text className="text-2xl font-bold text-red-400">{stats.accidents}</Text>
                  <Text className="text-gray-400 text-sm">Accidents</Text>
                </View>
              </View>
            </LinearGradient>

            {/* Enhanced Filter Section */}
            <LinearGradient
              colors={['rgba(40, 40, 40, 0.95)', 'rgba(20, 20, 20, 0.95)']}
              className="rounded-2xl p-4 mb-6 shadow-xl shadow-purple-500/10 border border-gray-700/30"
            >
              <Text className="text-white text-lg font-semibold mb-3">Filter & Sort</Text>

              <View className="flex-row justify-between mb-3">
                <TouchableOpacity
                  onPress={() => setFilterType('all')}
                  className={`px-4 py-2 rounded-xl flex-1 mr-2 ${
                    filterType === 'all' ? 'bg-blue-600 shadow-blue-500/30' : 'bg-gray-700/50'
                  }`}
                >
                  <Text className={`text-center font-medium ${
                    filterType === 'all' ? 'text-white' : 'text-gray-300'
                  }`}>All</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setFilterType('environmental_hazard')}
                  className={`px-4 py-2 rounded-xl flex-1 mx-1 ${
                    filterType === 'environmental_hazard' ? 'bg-green-600 shadow-green-500/30' : 'bg-gray-700/50'
                  }`}
                >
                  <Text className={`text-center font-medium ${
                    filterType === 'environmental_hazard' ? 'text-white' : 'text-gray-300'
                  }`}>Environmental</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setFilterType('accident')}
                  className={`px-4 py-2 rounded-xl flex-1 ml-2 ${
                    filterType === 'accident' ? 'bg-red-600 shadow-red-500/30' : 'bg-gray-700/50'
                  }`}
                >
                  <Text className={`text-center font-medium ${
                    filterType === 'accident' ? 'text-white' : 'text-gray-300'
                  }`}>Accidents</Text>
                </TouchableOpacity>
              </View>

              <View className="flex-row justify-between">
                <TouchableOpacity
                  onPress={() => setSortBy('upvotes')}
                  className={`px-3 py-2 rounded-lg flex-1 mr-1 ${
                    sortBy === 'upvotes' ? 'bg-blue-600/30 border border-blue-500' : 'bg-gray-700/30'
                  }`}
                >
                  <Text className={`text-center text-sm ${
                    sortBy === 'upvotes' ? 'text-blue-300' : 'text-gray-400'
                  }`}>Most Upvoted</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setSortBy('newest')}
                  className={`px-3 py-2 rounded-lg flex-1 mx-1 ${
                    sortBy === 'newest' ? 'bg-blue-600/30 border border-blue-500' : 'bg-gray-700/30'
                  }`}
                >
                  <Text className={`text-center text-sm ${
                    sortBy === 'newest' ? 'text-blue-300' : 'text-gray-400'
                  }`}>Newest</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setSortBy('downvotes')}
                  className={`px-3 py-2 rounded-lg flex-1 ml-1 ${
                    sortBy === 'downvotes' ? 'bg-blue-600/30 border border-blue-500' : 'bg-gray-700/30'
                  }`}
                >
                  <Text className={`text-center text-sm ${
                    sortBy === 'downvotes' ? 'text-blue-300' : 'text-gray-400'
                  }`}>Most Discussed</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
            {/* Enhanced Upload Section */}
            <LinearGradient
              colors={['rgba(30, 41, 59, 0.95)', 'rgba(15, 23, 42, 0.95)']}
              className="rounded-2xl p-6 mb-6 shadow-2xl shadow-blue-500/20 border border-gray-700/30"
            >
              <View className="flex-row items-center mb-6">
                <View className="bg-blue-600/20 rounded-full p-3 mr-4">
                  <Ionicons name="add-circle" size={28} color="#60A5FA" />
                </View>
                <View className="flex-1">
                  <Text className="text-white text-2xl font-bold">Report an Issue</Text>
                  <Text className="text-gray-400 text-sm mt-1">
                    Help your community by reporting environmental hazards or accidents
                  </Text>
                </View>
              </View>

              <View className="flex-row justify-between mb-6">
                <LinearGradient
                  colors={['#3B82F6', '#2563EB', '#1D4ED8']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  className="rounded-2xl shadow-xl shadow-blue-500/40 flex-1 mr-3"
                >
                  <TouchableOpacity
                    onPress={takeMedia}
                    className="items-center p-5"
                  >
                    <View className="bg-white/20 rounded-full p-3 mb-3">
                      <Ionicons name="camera" size={28} color="white" />
                    </View>
                    <Text className="text-white font-bold text-lg">Capture</Text>
                    <Text className="text-blue-100 text-xs mt-1">Take photo/video</Text>
                  </TouchableOpacity>
                </LinearGradient>

                <LinearGradient
                  colors={['#10B981', '#059669', '#047857']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  className="rounded-2xl shadow-xl shadow-green-500/40 flex-1 ml-3"
                >
                  <TouchableOpacity
                    onPress={pickMedia}
                    className="items-center p-5"
                  >
                    <View className="bg-white/20 rounded-full p-3 mb-3">
                      <Ionicons name="images" size={28} color="white" />
                    </View>
                    <Text className="text-white font-bold text-lg">Upload</Text>
                    <Text className="text-green-100 text-xs mt-1">From gallery</Text>
                  </TouchableOpacity>
                </LinearGradient>
              </View>

              {media && (
                <View className="w-full">
                  {/* Validation Error Display */}
                  {validationError && (
                    <View className="mb-4 bg-red-600/20 border border-red-500/30 rounded-2xl p-4">
                      <View className="flex-row items-center">
                        <MaterialCommunityIcons name="alert-circle" size={24} color="#EF4444" />
                        <Text className="text-red-400 font-medium ml-3 flex-1">{validationError}</Text>
                      </View>
                    </View>
                  )}

                  {/* Enhanced Media Preview */}
                  <View className="mb-6">
                    <View className="flex-row items-center justify-between mb-3">
                      <Text className="text-white text-lg font-semibold">Media Preview</Text>
                      {mediaMetadata && (
                        <View className="bg-gray-700/50 rounded-full px-3 py-1">
                          <Text className="text-gray-300 text-xs">
                            {(mediaMetadata.fileSize / (1024 * 1024)).toFixed(1)}MB
                          </Text>
                        </View>
                      )}
                    </View>

                    {mediaType === 'image' ? (
                      <View className="relative">
                        <View className="w-full rounded-2xl overflow-hidden shadow-2xl shadow-black/60 border-2 border-gray-600/30">
                          <Image
                            source={{ uri: media }}
                            className="w-full h-56"
                            resizeMode="cover"
                          />
                        </View>
                        <View className="absolute top-3 right-3 bg-black/70 rounded-full px-3 py-1">
                          <Text className="text-white text-xs font-medium">IMAGE</Text>
                        </View>
                        {mediaMetadata?.width && mediaMetadata?.height && (
                          <View className="absolute bottom-3 left-3 bg-black/70 rounded-full px-3 py-1">
                            <Text className="text-white text-xs">
                              {mediaMetadata.width}×{mediaMetadata.height}
                            </Text>
                          </View>
                        )}
                      </View>
                    ) : (
                      <View className="relative">
                        <View className="w-full h-56 rounded-2xl bg-gradient-to-br from-gray-800 to-gray-900 justify-center items-center shadow-2xl shadow-black/60 border-2 border-gray-600/30">
                          <LinearGradient
                            colors={['rgba(59, 130, 246, 0.3)', 'rgba(37, 99, 235, 0.1)']}
                            className="absolute inset-0 rounded-2xl"
                          />
                          <View className="bg-blue-600/20 rounded-full p-4 mb-3">
                            <Ionicons name="videocam" size={48} color="#60A5FA" />
                          </View>
                          <Text className="text-white font-semibold text-lg">Video Selected</Text>
                          <Text className="text-gray-400 text-sm mt-1">Ready to upload</Text>
                          {mediaMetadata?.duration && (
                            <Text className="text-blue-400 text-xs mt-1">
                              Duration: {Math.round(mediaMetadata.duration)}s
                            </Text>
                          )}
                        </View>
                        <View className="absolute top-3 right-3 bg-black/70 rounded-full px-3 py-1">
                          <Text className="text-white text-xs font-medium">VIDEO</Text>
                        </View>
                        {mediaMetadata?.width && mediaMetadata?.height && (
                          <View className="absolute bottom-3 left-3 bg-black/70 rounded-full px-3 py-1">
                            <Text className="text-white text-xs">
                              {mediaMetadata.width}×{mediaMetadata.height}
                            </Text>
                          </View>
                        )}
                      </View>
                    )}

                    {/* Upload Progress */}
                    {uploading && uploadProgress.total > 0 && (
                      <View className="mt-4 bg-gray-800/60 rounded-2xl p-4">
                        <View className="flex-row items-center justify-between mb-2">
                          <Text className="text-white font-medium">Uploading...</Text>
                          <Text className="text-blue-400 font-medium">{uploadProgress.percentage.toFixed(0)}%</Text>
                        </View>
                        <View className="bg-gray-700 rounded-full h-2 overflow-hidden">
                          <View
                            className="bg-blue-500 h-full rounded-full"
                            style={{ width: `${uploadProgress.percentage}%` }}
                          />
                        </View>
                        <Text className="text-gray-400 text-xs mt-2">
                          {(uploadProgress.loaded / (1024 * 1024)).toFixed(1)}MB / {(uploadProgress.total / (1024 * 1024)).toFixed(1)}MB
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Enhanced Issue Type Selection */}
                  <View className="mb-6">
                    <Text className="text-white text-lg font-semibold mb-4">Issue Type</Text>
                    <View className="flex-row justify-between">
                      <TouchableOpacity
                        onPress={() => setIssueType('environmental_hazard')}
                        className={`flex-1 mr-3 rounded-2xl shadow-xl ${
                          issueType === 'environmental_hazard'
                            ? 'shadow-green-500/40'
                            : 'shadow-black/20'
                        }`}
                      >
                        <LinearGradient
                          colors={issueType === 'environmental_hazard'
                            ? ['#10B981', '#059669']
                            : ['rgba(55, 65, 81, 0.8)', 'rgba(31, 41, 55, 0.8)']}
                          className="p-4 rounded-2xl border border-gray-600/30"
                        >
                          <View className="items-center">
                            <View className={`rounded-full p-3 mb-2 ${
                              issueType === 'environmental_hazard' ? 'bg-white/20' : 'bg-green-600/20'
                            }`}>
                              <MaterialCommunityIcons
                                name="leaf"
                                size={24}
                                color={issueType === 'environmental_hazard' ? 'white' : '#10B981'}
                              />
                            </View>
                            <Text className={`font-bold text-center ${
                              issueType === 'environmental_hazard' ? 'text-white' : 'text-gray-300'
                            }`}>
                              Environmental
                            </Text>
                            <Text className={`text-xs text-center mt-1 ${
                              issueType === 'environmental_hazard' ? 'text-green-100' : 'text-gray-400'
                            }`}>
                              Pollution, waste, etc.
                            </Text>
                          </View>
                        </LinearGradient>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => setIssueType('accident')}
                        className={`flex-1 ml-3 rounded-2xl shadow-xl ${
                          issueType === 'accident'
                            ? 'shadow-red-500/40'
                            : 'shadow-black/20'
                        }`}
                      >
                        <LinearGradient
                          colors={issueType === 'accident'
                            ? ['#EF4444', '#DC2626']
                            : ['rgba(55, 65, 81, 0.8)', 'rgba(31, 41, 55, 0.8)']}
                          className="p-4 rounded-2xl border border-gray-600/30"
                        >
                          <View className="items-center">
                            <View className={`rounded-full p-3 mb-2 ${
                              issueType === 'accident' ? 'bg-white/20' : 'bg-red-600/20'
                            }`}>
                              <MaterialCommunityIcons
                                name="car-emergency"
                                size={24}
                                color={issueType === 'accident' ? 'white' : '#EF4444'}
                              />
                            </View>
                            <Text className={`font-bold text-center ${
                              issueType === 'accident' ? 'text-white' : 'text-gray-300'
                            }`}>
                              Accident
                            </Text>
                            <Text className={`text-xs text-center mt-1 ${
                              issueType === 'accident' ? 'text-red-100' : 'text-gray-400'
                            }`}>
                              Traffic, emergency
                            </Text>
                          </View>
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Enhanced Location Section */}
                  <View className="mb-6">
                    <Text className="text-white text-lg font-semibold mb-4">Location</Text>
                    <TouchableOpacity
                      onPress={getCurrentLocation}
                      className="bg-gray-800/60 rounded-2xl p-5 border border-gray-600/30 shadow-xl shadow-black/20"
                    >
                      <View className="flex-row items-center">
                        <View className={`rounded-full p-3 mr-4 ${
                          location ? 'bg-blue-600/20' : 'bg-gray-600/20'
                        }`}>
                          <Ionicons
                            name="location"
                            size={24}
                            color={location ? '#60A5FA' : '#9CA3AF'}
                          />
                        </View>
                        <View className="flex-1">
                          {location ? (
                            <View>
                              <Text className="text-white font-medium text-base">{location.address}</Text>
                              <Text className="text-gray-400 text-sm mt-1">
                                {`${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`}
                                {location.accuracy ? ` (±${Math.round(location.accuracy)}m)` : ''}
                              </Text>
                              <View className="flex-row items-center mt-2">
                                <View className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                                <Text className="text-green-400 text-xs font-medium">Location confirmed</Text>
                              </View>
                            </View>
                          ) : (
                            <View>
                              <Text className="text-gray-400 font-medium">Add location (required)</Text>
                              <Text className="text-gray-500 text-sm mt-1">Tap to get current location</Text>
                            </View>
                          )}
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                      </View>
                    </TouchableOpacity>
                  </View>

                  {/* Enhanced Caption Section */}
                  <View className="mb-6">
                    <Text className="text-white text-lg font-semibold mb-4">Description</Text>
                    <View className="bg-gray-800/60 rounded-2xl border border-gray-600/30 shadow-xl shadow-black/20">
                      <TextInput
                        className="p-5 text-white text-base"
                        placeholder="Describe the issue in detail..."
                        placeholderTextColor="#9CA3AF"
                        value={caption}
                        onChangeText={setCaption}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                      />
                      <View className="flex-row justify-between items-center px-5 pb-3">
                        <Text className="text-gray-500 text-xs">
                          {caption.length}/500 characters
                        </Text>
                        <View className="flex-row items-center">
                          <View className={`w-2 h-2 rounded-full mr-2 ${
                            caption.length > 0 ? 'bg-green-500' : 'bg-gray-500'
                          }`} />
                          <Text className={`text-xs ${
                            caption.length > 0 ? 'text-green-400' : 'text-gray-500'
                          }`}>
                            {caption.length > 0 ? 'Ready' : 'Required'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Enhanced Submit Button */}
                  <TouchableOpacity
                    onPress={uploadMedia}
                    disabled={uploading || !caption || !location || !!validationError}
                    className={`rounded-2xl shadow-2xl ${
                      (uploading || !caption || !location || !!validationError) ? 'opacity-50' : ''
                    }`}
                  >
                    <LinearGradient
                      colors={uploading
                        ? ['#6B7280', '#4B5563']
                        : validationError
                        ? ['#EF4444', '#DC2626']
                        : ['#3B82F6', '#2563EB', '#1D4ED8']
                      }
                      className="px-8 py-5 rounded-2xl"
                    >
                      <View className="flex-row items-center justify-center">
                        {uploading ? (
                          <>
                            <MaterialCommunityIcons name="loading" size={24} color="white" />
                            <Text className="text-white font-bold text-lg ml-3">
                              {uploadProgress.percentage > 0 ? `Uploading ${uploadProgress.percentage.toFixed(0)}%` : 'Uploading...'}
                            </Text>
                          </>
                        ) : validationError ? (
                          <>
                            <MaterialCommunityIcons name="alert-circle" size={24} color="white" />
                            <Text className="text-white font-bold text-lg ml-3">Fix Errors</Text>
                          </>
                        ) : (
                          <>
                            <MaterialCommunityIcons name="send" size={24} color="white" />
                            <Text className="text-white font-bold text-lg ml-3">Submit Report</Text>
                          </>
                        )}
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>

                  {/* Upload Requirements */}
                  <View className="mt-4 bg-gray-800/40 rounded-xl p-4">
                    <Text className="text-gray-400 text-sm font-medium mb-2">Requirements:</Text>
                    <View className="space-y-1">
                      <View className="flex-row items-center">
                        <View className={`w-2 h-2 rounded-full mr-3 ${caption ? 'bg-green-500' : 'bg-gray-500'}`} />
                        <Text className={`text-sm ${caption ? 'text-green-400' : 'text-gray-400'}`}>
                          Description added
                        </Text>
                      </View>
                      <View className="flex-row items-center">
                        <View className={`w-2 h-2 rounded-full mr-3 ${location ? 'bg-green-500' : 'bg-gray-500'}`} />
                        <Text className={`text-sm ${location ? 'text-green-400' : 'text-gray-400'}`}>
                          Location confirmed
                        </Text>
                      </View>
                      <View className="flex-row items-center">
                        <View className={`w-2 h-2 rounded-full mr-3 ${!validationError ? 'bg-green-500' : 'bg-red-500'}`} />
                        <Text className={`text-sm ${!validationError ? 'text-green-400' : 'text-red-400'}`}>
                          {!validationError ? 'Media validated' : 'Media validation failed'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              )}
            </LinearGradient>

            {/* Enhanced Community Reports Section */}
            <View className="mb-8">
              <View className="flex-row items-center justify-between mb-4">
                <View>
                  <Text className="text-white text-2xl font-bold">Community Reports</Text>
                  <Text className="text-gray-400 text-sm">
                    {filteredPosts.length} {filterType === 'all' ? 'total' : filterType.replace('_', ' ')} reports
                  </Text>
                </View>
                <View className="bg-blue-600/20 rounded-full px-4 py-2">
                  <Text className="text-blue-400 font-medium text-sm">Live Feed</Text>
                </View>
              </View>

              {filteredPosts.length > 0 ? (
                <View className="space-y-4">
                  {filteredPosts.map((post, index) => {
                    const { upvotes, downvotes, userVote } = getVoteCounts(post);
                    return (
                      <Animated.View
                        key={`${post.id}-${index}`}
                        ref={ref => postRefs.current[post.id] = ref as any}
                        style={{
                          opacity: fadeAnim,
                          transform: [{
                            translateY: slideAnim.interpolate({
                              inputRange: [0, 50],
                              outputRange: [0, 50 + (index * 10)]
                            })
                          }]
                        }}
                        className={`rounded-2xl overflow-hidden border shadow-2xl ${
                          post.id === selectedPostId
                            ? 'border-2 border-blue-500 shadow-blue-500/30'
                            : 'border-gray-700/30 shadow-black/20'
                        }`}
                      >
                        <FeedPost
                          id={post.id}
                          type={post.type}
                          url={post.url}
                          caption={post.caption}
                          upvotes={upvotes}
                          downvotes={downvotes}
                          userVote={userVote}
                          onVoteChange={loadPosts}
                          issue_type={post.issue_type}
                          location={post.location}
                          latitude={post.latitude}
                          longitude={post.longitude}
                        />
                      </Animated.View>
                    );
                  })}
                </View>
              ) : (
                <LinearGradient
                  colors={['rgba(30, 41, 59, 0.95)', 'rgba(15, 23, 42, 0.95)']}
                  className="items-center justify-center py-16 rounded-2xl shadow-2xl shadow-blue-500/10 border border-gray-700/30"
                >
                  <View className="bg-blue-600/20 rounded-full p-6 mb-4">
                    <MaterialCommunityIcons name="clipboard-text-outline" size={48} color="#60A5FA" />
                  </View>
                  <Text className="text-white text-xl font-bold mb-2">No reports yet</Text>
                  <Text className="text-gray-400 text-center text-sm max-w-xs">
                    {filterType === 'all'
                      ? 'Be the first to report an issue in your community'
                      : `No ${filterType.replace('_', ' ')} reports found. Try changing the filter.`
                    }
                  </Text>
                  {filterType !== 'all' && (
                    <TouchableOpacity
                      onPress={() => setFilterType('all')}
                      className="mt-4 bg-blue-600/20 px-4 py-2 rounded-xl"
                    >
                      <Text className="text-blue-400 font-medium">Show all reports</Text>
                    </TouchableOpacity>
                  )}
                </LinearGradient>
              )}
            </View>
          </SafeAreaView>
        </ScrollView>
      </Animated.View>
    </View>
  );
}
