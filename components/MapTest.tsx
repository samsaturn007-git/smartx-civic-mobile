import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Platform } from 'react-native';

export default function MapTest() {
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const testRegion = {
    latitude: 19.2183,
    longitude: 72.9781,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  const showMapStatus = () => {
    if (mapError) {
      Alert.alert('Map Error', mapError);
    } else if (mapReady) {
      Alert.alert('Map Status', 'Map is working correctly! ✅');
    } else {
      Alert.alert('Map Status', 'Map is loading...');
    }
  };

  return (
    <View className="flex-1">
      {/* Header */}
      <View className="absolute top-12 left-4 right-4 z-10">
        <LinearGradient
          colors={['rgba(30, 41, 59, 0.95)', 'rgba(15, 23, 42, 0.95)']}
          className="rounded-2xl p-4 border border-gray-700/30"
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-white font-bold text-lg">Map Test</Text>
              <Text className="text-gray-400 text-sm">
                Status: {mapError ? '❌ Error' : mapReady ? '✅ Ready' : '⏳ Loading'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={showMapStatus}
              className="bg-blue-600/20 rounded-full p-2"
            >
              <MaterialCommunityIcons name="information" size={20} color="#60A5FA" />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>

      {/* Map */}
      <MapView
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        style={{ flex: 1 }}
        initialRegion={testRegion}
        showsUserLocation={true}
        showsMyLocationButton={false}
        loadingEnabled={true}
        loadingIndicatorColor="#60A5FA"
        onMapReady={() => {
          console.log('✅ Map is ready');
          setMapReady(true);
          setMapError(null);
        }}
        onError={(error) => {
          console.error('❌ Map error:', error);
          setMapError(`Map failed to load: ${error.message || 'Unknown error'}`);
        }}
      >
        {/* Test marker */}
        <Marker
          coordinate={testRegion}
          title="Test Location"
          description="If you can see this, the map is working!"
        >
          <View className="bg-blue-500 w-8 h-8 rounded-full items-center justify-center border-2 border-white">
            <MaterialCommunityIcons name="map-marker" size={20} color="white" />
          </View>
        </Marker>
      </MapView>

      {/* Error Display */}
      {mapError && (
        <View className="absolute bottom-4 left-4 right-4">
          <LinearGradient
            colors={['rgba(220, 38, 38, 0.95)', 'rgba(153, 27, 27, 0.95)']}
            className="rounded-2xl p-4 border border-red-500/30"
          >
            <View className="flex-row items-center mb-2">
              <MaterialCommunityIcons name="alert-circle" size={20} color="white" />
              <Text className="text-white font-bold ml-2">Map Error</Text>
            </View>
            <Text className="text-red-100 text-sm">{mapError}</Text>
          </LinearGradient>
        </View>
      )}

      {/* Success Display */}
      {mapReady && !mapError && (
        <View className="absolute bottom-4 left-4 right-4">
          <LinearGradient
            colors={['rgba(34, 197, 94, 0.95)', 'rgba(21, 128, 61, 0.95)']}
            className="rounded-2xl p-4 border border-green-500/30"
          >
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="check-circle" size={20} color="white" />
              <Text className="text-white font-bold ml-2">Map Ready!</Text>
            </View>
            <Text className="text-green-100 text-sm mt-1">
              Google Maps is configured correctly and working.
            </Text>
          </LinearGradient>
        </View>
      )}
    </View>
  );
}
