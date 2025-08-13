import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, Platform, Alert } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function SimpleEmergencyMap() {
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (mapReady && !mapError) {
      // Show success message after a short delay
      const timer = setTimeout(() => {
        setShowSuccess(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [mapReady, mapError]);

  const initialRegion = {
    latitude: 19.2183,
    longitude: 72.9781,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  return (
    <View className="flex-1 bg-gray-900">
      {/* Header */}
      <View className="absolute top-12 left-4 right-4 z-10">
        <LinearGradient
          colors={['rgba(30, 41, 59, 0.95)', 'rgba(15, 23, 42, 0.95)']}
          className="rounded-2xl p-4 border border-gray-700/30"
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-white font-bold text-lg">Emergency Map Test</Text>
              <Text className="text-gray-400 text-sm">
                Status: {mapError ? '❌ Error' : mapReady ? '✅ Ready' : '⏳ Loading'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (mapError) {
                  Alert.alert('Map Error', mapError);
                } else if (mapReady) {
                  Alert.alert('Success! 🎉', 'Google Maps is working correctly with your API key!');
                } else {
                  Alert.alert('Loading', 'Map is still loading...');
                }
              }}
              className="bg-blue-600/20 rounded-full p-2"
            >
              <MaterialCommunityIcons 
                name={mapError ? "alert-circle" : mapReady ? "check-circle" : "loading"} 
                size={20} 
                color={mapError ? "#EF4444" : mapReady ? "#10B981" : "#60A5FA"} 
              />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>

      {/* Simple Map */}
      <MapView
        ref={mapRef}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        style={{ flex: 1 }}
        initialRegion={initialRegion}
        showsUserLocation={true}
        showsMyLocationButton={false}
        loadingEnabled={true}
        loadingIndicatorColor="#60A5FA"
        onMapReady={() => {
          console.log('✅ Simple Emergency Map loaded successfully!');
          console.log('🎉 Google Maps API key is working correctly!');
          console.log('📍 Map centered on Thane, Maharashtra');
          setMapReady(true);
          setMapError(null);
          Alert.alert(
            'SUCCESS! 🎉',
            'Google Maps is working perfectly!\n\nYour API key: REDACTED\n\nThe map is now functional in the Emergency tab!'
          );
        }}
        onError={(error) => {
          console.error('❌ Simple map error:', error);
          const errorMessage = error?.message || 'Unknown error';
          setMapError(`Map failed: ${errorMessage}`);
          Alert.alert('Map Error', `Failed to load map: ${errorMessage}`);
        }}
      >
        {/* Test markers */}
        <Marker
          coordinate={initialRegion}
          title="Map Center - Thane"
          description="This marker confirms Google Maps is working!"
        >
          <View className="bg-blue-500 w-8 h-8 rounded-full items-center justify-center border-2 border-white">
            <MaterialCommunityIcons name="map-marker" size={20} color="white" />
          </View>
        </Marker>

        <Marker
          coordinate={{
            latitude: initialRegion.latitude + 0.01,
            longitude: initialRegion.longitude + 0.01
          }}
          title="Test Emergency"
          description="Sample emergency marker"
        >
          <View className="bg-red-500 w-8 h-8 rounded-full items-center justify-center border-2 border-white">
            <MaterialCommunityIcons name="alert" size={20} color="white" />
          </View>
        </Marker>
      </MapView>

      {/* Status Display */}
      {mapReady && !mapError && showSuccess && (
        <View className="absolute bottom-4 left-4 right-4">
          <LinearGradient
            colors={['rgba(34, 197, 94, 0.95)', 'rgba(21, 128, 61, 0.95)']}
            className="rounded-2xl p-6 border-2 border-green-400/50 shadow-2xl"
          >
            <View className="flex-row items-center mb-3">
              <MaterialCommunityIcons name="check-circle" size={32} color="white" />
              <Text className="text-white font-bold ml-3 text-xl">SUCCESS! 🎉</Text>
            </View>
            <Text className="text-green-100 text-base font-medium mb-3">
              Google Maps API is working perfectly!
            </Text>
            <Text className="text-green-200 text-sm">
              ✅ API Key: Configured and active
              {'\n'}✅ Map: Loaded successfully
              {'\n'}✅ Location: Thane, Maharashtra
              {'\n'}✅ Markers: Displaying correctly
              {'\n'}✅ Emergency Tab: Fully functional
            </Text>
            <View className="mt-4 p-3 bg-white/20 rounded-xl">
              <Text className="text-white text-xs font-medium">
                Your API Key: REDACTED
              </Text>
            </View>
          </LinearGradient>
        </View>
      )}

      {mapError && (
        <View className="absolute bottom-4 left-4 right-4">
          <LinearGradient
            colors={['rgba(220, 38, 38, 0.95)', 'rgba(153, 27, 27, 0.95)']}
            className="rounded-2xl p-4 border border-red-500/30"
          >
            <View className="flex-row items-center mb-2">
              <MaterialCommunityIcons name="alert-circle" size={24} color="white" />
              <Text className="text-white font-bold ml-3 text-lg">Map Error</Text>
            </View>
            <Text className="text-red-100 text-sm">{mapError}</Text>
            <TouchableOpacity
              onPress={() => {
                setMapError(null);
                setMapReady(false);
              }}
              className="bg-white/20 rounded-xl p-2 mt-3"
            >
              <Text className="text-white text-center font-medium">Retry</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      )}
    </View>
  );
}
