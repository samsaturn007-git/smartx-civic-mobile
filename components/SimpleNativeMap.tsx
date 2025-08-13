import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, Animated, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface Marker {
  latitude: number;
  longitude: number;
  title: string;
  description?: string;
  color?: string;
  id?: string;
  isHighlighted?: boolean;
  isAnimated?: boolean;
  incidentType?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
}

interface SimpleNativeMapProps {
  latitude: number;
  longitude: number;
  markers?: Marker[];
  onMarkerPress?: (marker: Marker) => void;
  style?: any;
  cityName?: string;
}

export default function SimpleNativeMap({
  latitude,
  longitude,
  markers = [],
  onMarkerPress,
  style,
  cityName = 'Selected Location'
}: SimpleNativeMapProps) {
  const animatedValues = useRef<{ [key: string]: Animated.Value }>({});

  // Initialize animated values for animated markers
  useEffect(() => {
    markers.forEach(marker => {
      if (marker.isAnimated && marker.id && !animatedValues.current[marker.id]) {
        animatedValues.current[marker.id] = new Animated.Value(1);

        // Start animation based on incident type
        const animation = marker.incidentType === 'accident'
          ? Animated.loop(
              Animated.sequence([
                Animated.timing(animatedValues.current[marker.id], {
                  toValue: 1.3,
                  duration: 1000,
                  useNativeDriver: true,
                }),
                Animated.timing(animatedValues.current[marker.id], {
                  toValue: 1,
                  duration: 1000,
                  useNativeDriver: true,
                }),
              ])
            )
          : Animated.loop(
              Animated.sequence([
                Animated.timing(animatedValues.current[marker.id], {
                  toValue: 1.2,
                  duration: 600,
                  useNativeDriver: true,
                }),
                Animated.timing(animatedValues.current[marker.id], {
                  toValue: 1,
                  duration: 400,
                  useNativeDriver: true,
                }),
                Animated.timing(animatedValues.current[marker.id], {
                  toValue: 1.1,
                  duration: 300,
                  useNativeDriver: true,
                }),
                Animated.timing(animatedValues.current[marker.id], {
                  toValue: 1,
                  duration: 300,
                  useNativeDriver: true,
                }),
              ])
            );

        animation.start();
      }
    });
  }, [markers]);

  const handleMarkerPress = (marker: Marker) => {
    if (onMarkerPress) {
      onMarkerPress(marker);
    } else {
      Alert.alert(marker.title, marker.description || 'No additional information available');
    }
  };

  const getMarkerIcon = (marker: Marker) => {
    if (marker.title.toLowerCase().includes('accident') || marker.description?.includes('Accident')) {
      return 'car-crash';
    } else if (marker.title.toLowerCase().includes('environmental') || marker.description?.includes('Environmental')) {
      return 'leaf';
    } else if (marker.title.toLowerCase().includes('hospital')) {
      return 'hospital-box';
    } else if (marker.title.toLowerCase().includes('fire')) {
      return 'fire-truck';
    } else if (marker.title.toLowerCase().includes('police')) {
      return 'shield-account';
    } else if (marker.title.toLowerCase().includes('emergency')) {
      return 'alert-circle';
    }
    return 'map-marker';
  };

  const getMarkerColor = (marker: Marker) => {
    if (marker.color) return marker.color;
    if (marker.description?.includes('Accident')) return '#EF4444';
    if (marker.description?.includes('Environmental')) return '#F97316';
    if (marker.title.toLowerCase().includes('hospital')) return '#10B981';
    if (marker.title.toLowerCase().includes('fire')) return '#F59E0B';
    if (marker.title.toLowerCase().includes('police')) return '#3B82F6';
    return '#EF4444';
  };

  return (
    <View style={[{ flex: 1 }, style]}>
      <LinearGradient
        colors={['#1F2937', '#111827']}
        style={{ flex: 1 }}
      >
        {/* Map Header */}
        <View className="bg-gray-800/50 p-4 border-b border-gray-700/30">
          <View className="flex-row items-center justify-center">
            <MaterialCommunityIcons name="map" size={24} color="#60A5FA" />
            <Text className="text-white text-lg font-semibold ml-2">{cityName}</Text>
          </View>
          <Text className="text-gray-400 text-sm text-center mt-1">
            Lat: {latitude.toFixed(4)}, Lng: {longitude.toFixed(4)}
          </Text>
        </View>

        {/* Emergency Services List */}
        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          <Text className="text-white text-xl font-bold mb-4">Emergency Services</Text>
          
          {markers.length === 0 ? (
            <View className="bg-gray-800/50 rounded-2xl p-6 items-center">
              <MaterialCommunityIcons name="map-marker-off" size={48} color="#6B7280" />
              <Text className="text-gray-400 text-center mt-3">
                No emergency services data available for this location
              </Text>
            </View>
          ) : (
            <View className="space-y-3">
              {markers.map((marker, index) => {
                const animatedValue = marker.id && animatedValues.current[marker.id];
                const CardComponent = marker.isAnimated ? Animated.View : View;

                return (
                  <TouchableOpacity
                    key={index}
                    onPress={() => handleMarkerPress(marker)}
                    activeOpacity={0.7}
                  >
                    <CardComponent
                      className={`rounded-2xl p-4 border ${
                        marker.isAnimated
                          ? marker.incidentType === 'accident'
                            ? 'bg-red-600/30 border-red-500/70'
                            : 'bg-orange-600/30 border-orange-500/70'
                          : marker.isHighlighted
                            ? 'bg-blue-600/20 border-blue-500/50'
                            : 'bg-gray-800/70 border-gray-700/30'
                      }`}
                      style={marker.isAnimated && animatedValue ? {
                        transform: [{ scale: animatedValue }],
                        shadowColor: marker.incidentType === 'accident' ? '#EF4444' : '#F97316',
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.8,
                        shadowRadius: 10,
                        elevation: 10,
                      } : {}}
                    >
                      <View className="flex-row items-start">
                        {/* User Image or Icon */}
                        {marker.imageUrl ? (
                          <Animated.View
                            className="mr-4"
                            style={[
                              marker.isAnimated && animatedValue ? {
                                transform: [{ scale: animatedValue }],
                              } : {}
                            ]}
                          >
                            <View className="relative">
                              <Image
                                source={{ uri: marker.imageUrl }}
                                className="w-16 h-16 rounded-xl"
                                style={{
                                  borderWidth: 2,
                                  borderColor: getMarkerColor(marker),
                                }}
                                resizeMode="cover"
                              />
                              {/* Badge overlay */}
                              <View
                                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full items-center justify-center"
                                style={{ backgroundColor: getMarkerColor(marker) }}
                              >
                                <MaterialCommunityIcons
                                  name={getMarkerIcon(marker) as any}
                                  size={12}
                                  color="white"
                                />
                              </View>
                              {/* Animation indicator */}
                              {marker.isAnimated && (
                                <View className="absolute -top-1 -left-1 w-4 h-4 bg-yellow-400 rounded-full items-center justify-center">
                                  <Text className="text-xs">✨</Text>
                                </View>
                              )}
                            </View>
                          </Animated.View>
                        ) : (
                          <Animated.View
                            className="w-12 h-12 rounded-full items-center justify-center mr-4"
                            style={[
                              { backgroundColor: getMarkerColor(marker) + '20' },
                              marker.isAnimated && animatedValue ? {
                                transform: [{ scale: animatedValue }],
                              } : {}
                            ]}
                          >
                            <MaterialCommunityIcons
                              name={getMarkerIcon(marker) as any}
                              size={marker.isAnimated ? 28 : 24}
                              color={getMarkerColor(marker)}
                            />
                          </Animated.View>
                        )}
                )}

                        <View className="flex-1">
                          <Text className={`font-semibold text-lg mb-1 ${
                            marker.isAnimated ? 'text-white' : 'text-white'
                          }`}>
                            {marker.title}
                            {marker.isAnimated && (
                              <Text className="text-yellow-400 ml-2">✨</Text>
                            )}
                          </Text>
                          {marker.description && (
                            <Text className="text-gray-400 text-sm mb-2">
                              {marker.description}
                            </Text>
                          )}
                          <View className="flex-row items-center">
                            <MaterialCommunityIcons name="map-marker" size={16} color="#6B7280" />
                            <Text className="text-gray-500 text-xs ml-1">
                              {marker.latitude.toFixed(4)}, {marker.longitude.toFixed(4)}
                            </Text>
                            {marker.isAnimated && (
                              <Text className="text-yellow-400 text-xs ml-2">📍 VIEWING</Text>
                            )}
                          </View>
                        </View>

                        <MaterialCommunityIcons name="chevron-right" size={20} color="#6B7280" />
                      </View>
                    </CardComponent>
                  </TouchableOpacity>
                );
              })}
              ))}
            </View>
          )}

          {/* Quick Actions */}
          <View className="mt-6">
            <Text className="text-white text-lg font-semibold mb-3">Quick Actions</Text>
            <View className="flex-row flex-wrap gap-3">
              <TouchableOpacity 
                className="bg-red-600/20 border border-red-600/30 rounded-xl p-3 flex-1 min-w-[140px]"
                onPress={() => Alert.alert('Emergency Call', 'In a real emergency, this would dial emergency services')}
              >
                <View className="items-center">
                  <MaterialCommunityIcons name="phone" size={24} color="#EF4444" />
                  <Text className="text-red-400 font-medium mt-1">Call 911</Text>
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity 
                className="bg-blue-600/20 border border-blue-600/30 rounded-xl p-3 flex-1 min-w-[140px]"
                onPress={() => Alert.alert('Location Share', 'This would share your current location with emergency contacts')}
              >
                <View className="items-center">
                  <MaterialCommunityIcons name="share-variant" size={24} color="#3B82F6" />
                  <Text className="text-blue-400 font-medium mt-1">Share Location</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* Map Alternative Notice */}
          <View className="mt-6 bg-amber-600/10 border border-amber-600/30 rounded-xl p-4">
            <View className="flex-row items-start">
              <MaterialCommunityIcons name="information" size={20} color="#F59E0B" />
              <View className="ml-3 flex-1">
                <Text className="text-amber-400 font-medium mb-1">Alternative Map View</Text>
                <Text className="text-amber-300/80 text-sm">
                  This is a simplified view of emergency services. For full interactive maps, 
                  consider using OpenStreetMap or other mapping services.
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
    </View>
  );
}
