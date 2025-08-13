
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCity } from '../providers/CityProvider';
import CitySelector from './CitySelector';

interface ReusableHeaderProps {
  title: string;
  goBack?: boolean;
  showCitySelector?: boolean;
}

export default function ReusableHeader({ title, goBack = false, showCitySelector = true }: ReusableHeaderProps) {
  const router = useRouter();
  const { selectedCity, selectedCityLabel, cities, setSelectedCity } = useCity();

  return (
    <View className="bg-gray-800/95 backdrop-blur-lg border-b border-gray-700/30">
      <View className="flex-row items-center justify-between px-4 py-4">
        {/* Left side - Back button or spacer */}
        <View className="flex-1">
          {goBack ? (
            <TouchableOpacity
              onPress={() => router.back()}
              className="flex-row items-center bg-gray-700/50 rounded-full px-3 py-2 self-start"
            >
              <Ionicons name="chevron-back" size={20} color="white" />
              <Text className="text-white text-sm font-medium ml-1">Back</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Center - Title */}
        <View className="flex-2 items-center">
          <Text className="text-white text-xl font-bold">{title}</Text>
        </View>

        {/* Right side - City selector */}
        <View className="flex-1 items-end">
          {showCitySelector ? (
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="map-marker" size={16} color="#60A5FA" />
              <CitySelector
                cities={cities}
                selectedCity={selectedCity}
                onCityChange={setSelectedCity}
                compact={true}
              />
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
