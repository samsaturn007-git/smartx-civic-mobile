import React, { useEffect, useState } from 'react';
import { View, Alert, TouchableOpacity, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ReusableHeader from '../../components/ReusableHeader';
import { useCity } from '../../providers/CityProvider';
import { useEmergencyMap } from '../../providers/EmergencyMapProvider';
import { getPostsWithLocation, Post, subscribeToNewPosts } from '../../utils/supabase';
import OpenStreetMap from '../../components/OpenStreetMap';
import MapboxMap from '../../components/MapboxMap';
import SimpleNativeMap from '../../components/SimpleNativeMap';

// City coordinates mapping
const CITY_COORDINATES = {
  thane: { latitude: 19.2183, longitude: 72.9781 },
  borivali: { latitude: 19.2307, longitude: 72.8567 },
  pune: { latitude: 18.5204, longitude: 73.8567 },
  nashik: { latitude: 19.9975, longitude: 73.7898 },
  kharghar: { latitude: 19.0474, longitude: 73.0695 },
  panvel: { latitude: 19.0259, longitude: 73.1172 },
};

type MapType = 'openstreet' | 'mapbox' | 'native';

export default function Emergency() {
  const { selectedCity, selectedCityLabel } = useCity();
  const {
    selectedIncident,
    highlightedIncidentId,
    animatedIncidentId,
    mapCenter,
    clearSelection
  } = useEmergencyMap();

  const [mapKey, setMapKey] = useState(0);
  const [mapType, setMapType] = useState<MapType>('openstreet');
  const [incidents, setIncidents] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  // Get coordinates for selected city
  const cityCoords = CITY_COORDINATES[selectedCity as keyof typeof CITY_COORDINATES] || CITY_COORDINATES.thane;

  // Load incidents when component mounts or city changes
  useEffect(() => {
    loadIncidents();
    setMapKey(prev => prev + 1);
  }, [selectedCity]);

  // Update map when selected incident changes
  useEffect(() => {
    if (selectedIncident) {
      // Add selected incident to list if not present
      setIncidents(prevIncidents => {
        const exists = prevIncidents.some(inc => inc.id === selectedIncident.id);
        if (!exists) {
          return [selectedIncident, ...prevIncidents];
        }
        return prevIncidents;
      });
      // Force map re-render
      setMapKey(prev => prev + 1);
    }
  }, [selectedIncident, animatedIncidentId]);

  // Set up real-time subscription for new incidents
  useEffect(() => {
    const subscription = subscribeToNewPosts((newPost) => {
      if (newPost.latitude && newPost.longitude) {
        setIncidents(prevIncidents => {
          const exists = prevIncidents.some(p => p.id === newPost.id);
          if (!exists) {
            return [newPost, ...prevIncidents];
          }
          return prevIncidents;
        });
      }
    });

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, []);

  const loadIncidents = async () => {
    try {
      setLoading(true);

      // Calculate bounds for the selected city (roughly 0.1 degree radius)
      const bounds = {
        north: cityCoords.latitude + 0.1,
        south: cityCoords.latitude - 0.1,
        east: cityCoords.longitude + 0.1,
        west: cityCoords.longitude - 0.1,
      };

      const posts = await getPostsWithLocation(bounds);
      setIncidents(posts);
    } catch (error) {
      console.error('Error loading incidents:', error);
      Alert.alert('Error', 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  };

  // Convert incidents to map markers
  const incidentMarkers = incidents.map(incident => ({
    latitude: incident.latitude,
    longitude: incident.longitude,
    title: incident.caption || 'Reported Incident',
    description: `${incident.issue_type === 'accident' ? '🚨 Accident' : '⚠️ Environmental Hazard'} - ${incident.location}`,
    color: incident.issue_type === 'accident' ? '#EF4444' : '#F97316',
    id: incident.id,
    isHighlighted: incident.id === highlightedIncidentId,
    isAnimated: incident.id === animatedIncidentId,
    incidentType: incident.issue_type,
    imageUrl: incident.url,
    thumbnailUrl: incident.url
  }));

  const handleMarkerPress = (marker: any) => {
    // Find the full incident data
    const incident = incidents.find(inc => inc.id === marker.id);
    if (incident) {
      Alert.alert(
        incident.caption || 'Reported Incident',
        `${incident.issue_type === 'accident' ? '🚨 Accident' : '⚠️ Environmental Hazard'}\n\n` +
        `Location: ${incident.location}\n` +
        `Reported: ${new Date(incident.created_at).toLocaleDateString()}`,
        [
          { text: 'Close', style: 'cancel' },
          {
            text: 'View Details',
            onPress: () => {
              // Could navigate to a detailed view or feedback page
              console.log('View details for incident:', incident.id);
            }
          }
        ]
      );
    } else {
      Alert.alert(marker.title, marker.description);
    }
  };

  // Determine map center - use selected incident location or city center
  const mapCenterCoords = mapCenter || cityCoords;
  const mapZoom = mapCenter?.zoom || 13;

  const renderMap = () => {
    const commonProps = {
      latitude: mapCenterCoords.latitude,
      longitude: mapCenterCoords.longitude,
      markers: incidentMarkers,
      onMarkerPress: handleMarkerPress,
      style: { flex: 1 }
    };

    switch (mapType) {
      case 'mapbox':
        return <MapboxMap key={mapKey} {...commonProps} zoom={mapZoom} />;
      case 'native':
        return <SimpleNativeMap key={mapKey} {...commonProps} cityName={selectedCityLabel} />;
      case 'openstreet':
      default:
        return <OpenStreetMap key={mapKey} {...commonProps} zoom={mapZoom} />;
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#111827' }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ReusableHeader title="Emergency Map" />

        {/* Incident Stats */}
        <View className="bg-gray-800/50 px-4 py-3 border-b border-gray-700/30">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="alert-circle" size={20} color="#F97316" />
              <Text className="text-white font-medium ml-2">
                {loading ? 'Loading...' : `${incidents.length} Active Incidents`}
              </Text>
            </View>
            <TouchableOpacity
              onPress={loadIncidents}
              className="bg-blue-600/20 px-3 py-1.5 rounded-lg"
              disabled={loading}
            >
              <MaterialCommunityIcons
                name="refresh"
                size={16}
                color={loading ? '#6B7280' : '#60A5FA'}
              />
            </TouchableOpacity>
          </View>
          {selectedIncident && (
            <View className="mt-2 bg-blue-600/10 rounded-lg p-2 flex-row items-center justify-between">
              <Text className="text-blue-400 text-sm flex-1">
                📍 Viewing: {selectedIncident.caption || 'Selected Incident'}
              </Text>
              <TouchableOpacity
                onPress={clearSelection}
                className="bg-gray-600/50 px-2 py-1 rounded"
              >
                <MaterialCommunityIcons name="close" size={14} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Map Type Selector */}
        <View className="bg-gray-800/50 p-3 border-b border-gray-700/30">
          <View className="flex-row justify-center space-x-2">
            <TouchableOpacity
              onPress={() => setMapType('openstreet')}
              className={`px-4 py-2 rounded-full flex-row items-center ${
                mapType === 'openstreet' ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <MaterialCommunityIcons name="map" size={16} color="white" />
              <Text className="text-white text-sm font-medium ml-1">OpenStreet</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setMapType('mapbox')}
              className={`px-4 py-2 rounded-full flex-row items-center ${
                mapType === 'mapbox' ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <MaterialCommunityIcons name="map-outline" size={16} color="white" />
              <Text className="text-white text-sm font-medium ml-1">Mapbox</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setMapType('native')}
              className={`px-4 py-2 rounded-full flex-row items-center ${
                mapType === 'native' ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <MaterialCommunityIcons name="format-list-bulleted" size={16} color="white" />
              <Text className="text-white text-sm font-medium ml-1">List View</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Map Container */}
        {renderMap()}
      </SafeAreaView>
    </View>
  );
}
