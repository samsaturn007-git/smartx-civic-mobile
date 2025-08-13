import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

interface QuickAction {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  iconLibrary: 'MaterialCommunityIcons' | 'Ionicons';
  colors: string[];
  route: string;
  isPrimary?: boolean;
}

const quickActions: QuickAction[] = [
  {
    id: 'report',
    title: 'Report Issue',
    subtitle: 'Share environmental concerns',
    icon: 'camera',
    iconLibrary: 'Ionicons',
    colors: ['#3B82F6', '#8B5CF6'],
    route: '/(tabs)/feedback',
    isPrimary: true,
  },
  {
    id: 'emergency',
    title: 'Emergency',
    subtitle: 'View incident map',
    icon: 'alert',
    iconLibrary: 'MaterialCommunityIcons',
    colors: ['#EF4444', '#F97316'],
    route: '/(tabs)/emergency',
    isPrimary: true,
  },
  {
    id: 'community',
    title: 'Community Reports',
    subtitle: 'View local issues',
    icon: 'forum',
    iconLibrary: 'MaterialCommunityIcons',
    colors: ['#10B981', '#059669'],
    route: '/(tabs)/feedback',
    isPrimary: false,
  },
  {
    id: 'profile',
    title: 'Profile',
    subtitle: 'Settings & account',
    icon: 'account',
    iconLibrary: 'MaterialCommunityIcons',
    colors: ['#8B5CF6', '#7C3AED'],
    route: '/(tabs)/profile',
    isPrimary: false,
  },
];

export default function EnhancedQuickActions() {
  const router = useRouter();
  const { width } = Dimensions.get('window');

  return (
    <View className="mt-8 mb-6">
      <Text className="text-white text-xl font-bold mb-4 px-6">Quick Actions</Text>
      
      {/* Primary Actions Row */}
      <View className="flex-row px-6 space-x-4 mb-4">
        {quickActions
          .filter(action => action.isPrimary)
          .map((action, index) => (
            <PrimaryActionCard
              key={action.id}
              action={action}
              delay={index * 100}
              onPress={() => router.push(action.route as any)}
            />
          ))}
      </View>

      {/* Secondary Actions Row */}
      <View className="flex-row px-6 space-x-4">
        {quickActions
          .filter(action => !action.isPrimary)
          .map((action, index) => (
            <SecondaryActionCard
              key={action.id}
              action={action}
              delay={(index + 2) * 100}
              onPress={() => router.push(action.route as any)}
            />
          ))}
      </View>
    </View>
  );
}

// Primary Action Card Component
function PrimaryActionCard({ 
  action, 
  delay, 
  onPress 
}: { 
  action: QuickAction; 
  delay: number; 
  onPress: () => void; 
}) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entry animation
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 80,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Glow animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [delay]);

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const IconComponent = action.iconLibrary === 'Ionicons' ? Ionicons : MaterialCommunityIcons;

  return (
    <Animated.View
      className="flex-1"
      style={{
        transform: [{ scale: scaleAnim }, { scale: pressAnim }],
        opacity: fadeAnim,
      }}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        className="rounded-3xl overflow-hidden"
        activeOpacity={1}
        style={{ elevation: 8 }}
      >
        <LinearGradient
          colors={action.colors}
          className="p-6"
        >
          <Animated.View
            className="absolute inset-0 opacity-20"
            style={{
              opacity: glowAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.2, 0.4],
              }),
            }}
          >
            <LinearGradient
              colors={['rgba(255,255,255,0.3)', 'transparent']}
              className="flex-1"
            />
          </Animated.View>
          
          <View className="items-center">
            <View className="w-12 h-12 bg-white/20 rounded-2xl items-center justify-center mb-3">
              <IconComponent name={action.icon as any} size={24} color="white" />
            </View>
            <Text className="text-white font-bold text-lg text-center">
              {action.title}
            </Text>
            <Text className="text-white/80 text-sm text-center mt-1">
              {action.subtitle}
            </Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}

// Secondary Action Card Component
function SecondaryActionCard({ 
  action, 
  delay, 
  onPress 
}: { 
  action: QuickAction; 
  delay: number; 
  onPress: () => void; 
}) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 80,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [delay]);

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const IconComponent = action.iconLibrary === 'Ionicons' ? Ionicons : MaterialCommunityIcons;

  return (
    <Animated.View
      className="flex-1"
      style={{
        transform: [{ scale: scaleAnim }, { scale: pressAnim }],
        opacity: fadeAnim,
      }}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        className="bg-gray-800/90 backdrop-blur-lg p-4 rounded-2xl border border-gray-600/50"
        activeOpacity={1}
        style={{ backgroundColor: 'rgba(31, 41, 55, 0.9)' }}
      >
        <View className="flex-row items-center">
          <View 
            className="w-10 h-10 rounded-xl items-center justify-center mr-3"
            style={{ backgroundColor: action.colors[0] + '20' }}
          >
            <IconComponent name={action.icon as any} size={20} color={action.colors[0]} />
          </View>
          <View className="flex-1">
            <Text className="text-white font-medium text-sm">{action.title}</Text>
            <Text className="text-gray-400 text-xs">{action.subtitle}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={16} color="#6B7280" />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}
