import React from 'react';
import { View, Text, TouchableOpacity, Linking } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface EmergencyMapFallbackProps {
  onRetry: () => void;
}

export default function EmergencyMapFallback({ onRetry }: EmergencyMapFallbackProps) {
  const openGoogleMapsSetup = () => {
    Linking.openURL('https://developers.google.com/maps/documentation/android-sdk/get-api-key');
  };

  return (
    <View className="flex-1 items-center justify-center p-6">
      <LinearGradient
        colors={['rgba(30, 41, 59, 0.95)', 'rgba(15, 23, 42, 0.95)']}
        className="rounded-3xl p-8 items-center max-w-sm w-full border border-gray-700/30"
      >
        <View className="bg-red-600/20 rounded-full p-4 mb-6">
          <MaterialCommunityIcons name="map-marker-off" size={48} color="#EF4444" />
        </View>
        
        <Text className="text-white font-bold text-xl mb-3 text-center">
          Map Not Available
        </Text>
        
        <Text className="text-gray-300 text-center mb-6 leading-6">
          The emergency map requires Google Maps API configuration. Please set up your Google Maps API key to enable map functionality.
        </Text>
        
        <View className="space-y-3 w-full">
          <TouchableOpacity
            onPress={openGoogleMapsSetup}
            className="bg-blue-600 rounded-xl p-4 w-full"
          >
            <View className="flex-row items-center justify-center">
              <MaterialCommunityIcons name="open-in-new" size={20} color="white" />
              <Text className="text-white font-bold ml-2">Setup Guide</Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={onRetry}
            className="bg-gray-700 rounded-xl p-4 w-full"
          >
            <View className="flex-row items-center justify-center">
              <MaterialCommunityIcons name="refresh" size={20} color="white" />
              <Text className="text-white font-bold ml-2">Retry</Text>
            </View>
          </TouchableOpacity>
        </View>
        
        <View className="mt-6 p-4 bg-yellow-600/20 rounded-xl border border-yellow-500/30">
          <View className="flex-row items-center mb-2">
            <MaterialCommunityIcons name="information" size={16} color="#F59E0B" />
            <Text className="text-yellow-400 font-medium ml-2">Quick Setup</Text>
          </View>
          <Text className="text-yellow-200 text-sm">
            1. Get Google Maps API key{'\n'}
            2. Add to app.json config{'\n'}
            3. Rebuild the app
          </Text>
        </View>
      </LinearGradient>
    </View>
  );
}
