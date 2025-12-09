import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Animated, Dimensions, StatusBar, Modal } from 'react-native';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../providers/AuthProvider';
import { useCity } from '../../providers/CityProvider';
// Removed WeatherWidget and AQIWidget to avoid redundancy with HomeForecastMock
import CO2Widget from '../../components/CO2Widget';
// Replaced EnvironmentalScoreWidget with mock Forecast UI (UI-only change)
import HomeForecastMock from '../../components/HomeForecastMock';
import SearchLocationNCR from '../../components/SearchLocationNCR';
// Removed EnhancedQuickActions
import RealTimeMetrics from '../../components/RealTimeMetrics';
import { fetchEnhancedEnvironmentalData, type EnhancedEnvironmentalData } from '../../utils/enhancedEnvironmentalData';
import { subscribeToEnvironmentalUpdatesByCoords } from '../../services/realTimeEnvironmentalService';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { fetchCpcbByCoords, fetchCpcbByCityLabel } from '../../services/cpcbService';

interface User {
  id: string;
  username: string;
  email: string;
}

export default function Dashboard() {
  const router = useRouter();
  const { user } = useAuth() as { user: User | null };
  const { selectedCity, selectedCityLabel, cities, setSelectedCity } = useCity();

  // State management
  const [refreshing, setRefreshing] = useState(false);
  const [environmentalData, setEnvironmentalData] = useState<EnhancedEnvironmentalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCityDropdown, setShowCityDropdown] = useState(false); // dropdown disabled
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [displayCityLabel, setDisplayCityLabel] = useState<string>(selectedCityLabel);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const dropdownAnim = useRef(new Animated.Value(0)).current;
  const autoLocatedRef = useRef(false);

  // Screen dimensions
  const { width: screenWidth } = Dimensions.get('window');

  useEffect(() => {
    if (!user) {
      router.replace('/(auth)');
    }
  }, [user]);

  // Date formatting
  const currentDate = new Date();
  const formattedDate = currentDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });
  const formattedTime = currentDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });



  // Enhanced data fetching with error handling
  const fetchData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      setError(null);

      // Prefer CPCB RSS by reverse-geocoded city label; fallback to coords/API
      const cpcbByCity = displayCityLabel ? await fetchCpcbByCityLabel(displayCityLabel) : null;
      if (cpcbByCity) {
        setEnvironmentalData(cpcbByCity);
      } else if (coords) {
        const cpcbByCoords = await fetchCpcbByCoords(coords.lat, coords.lon);
        if (cpcbByCoords) {
          setEnvironmentalData(cpcbByCoords);
        } else {
          const data = await fetchEnhancedEnvironmentalData(selectedCity);
          setEnvironmentalData(data);
        }
      } else {
        const data = await fetchEnhancedEnvironmentalData(selectedCity);
        setEnvironmentalData(data);
      }

      // Content is now always visible - no fade animations needed
    } catch (error) {
      console.error('Error fetching environmental data:', error);
      setError('Failed to load environmental data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [selectedCity, displayCityLabel, coords]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Ask for location permission and auto-select nearest city without breaking existing flow
  useEffect(() => {
    const requestAndLocate = async () => {
      try {
        if (autoLocatedRef.current) return;
        autoLocatedRef.current = true;

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return; // Respect user choice; no changes to flow

        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lon: longitude });

        // Reverse geocode to get a human-readable city name
        try {
          const places = await Location.reverseGeocodeAsync({ latitude, longitude });
          const place = places[0];
          const cityName = place?.city || place?.subregion || place?.region || 'Your Location';
          setDisplayCityLabel(cityName);
        } catch {}

        // Trigger data fetch using new coords/city label
        await fetchData();
      } catch (e) {
        console.warn('Location permission/lookup failed:', e);
      }
    };

    requestAndLocate();
  }, [selectedCity, fetchData]);

  // Real-time data subscription using live coordinates
  useEffect(() => {
    if (!coords) return;

    const unsubscribe = subscribeToEnvironmentalUpdatesByCoords(coords.lat, coords.lon, async (realTimeData) => {
      try {
        // Prefer CPCB by coords if available
        const cpcbByCoords = await fetchCpcbByCoords(coords.lat, coords.lon);
        if (cpcbByCoords) {
          setEnvironmentalData(cpcbByCoords);
        } else {
          // Fallback to existing hardcoded city data for visuals
          const enhancedData = await fetchEnhancedEnvironmentalData(selectedCity);
          setEnvironmentalData(enhancedData);
        }
      } catch (error) {
        console.error('Error updating real-time data:', error);
      }
    });

    return unsubscribe;
  }, [coords, selectedCity]);

  // Loading spinner animation (using separate animation value)
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (loading) {
      const spinAnimation = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      );
      spinAnimation.start();
      return () => spinAnimation.stop();
    }
  }, [loading, spinAnim]);

  // Enhanced refresh with haptic feedback
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData(false);
    setRefreshing(false);
  }, [fetchData]);

  // City selection handler
  const handleCitySelect = useCallback(async (cityValue: string) => {
    try {
      if (cityValue !== selectedCity) {
        // Update provider city
        setSelectedCity(cityValue);
      }
      // Fetch immediately for the chosen city to ensure data updates
      setLoading(true);
      setError(null);
      const data = await fetchEnhancedEnvironmentalData(cityValue);
      setEnvironmentalData(data);
    } catch (err) {
      console.error('Error changing city:', err);
      setError('Failed to load data for the selected city.');
    } finally {
      setLoading(false);
    }
  }, [selectedCity, setSelectedCity]);

  // Dropdown disabled: keep animation refs unused intentionally
  const toggleDropdown = useCallback(() => {
    // no-op: manual city selection disabled
    return;
  }, []);



  // Enhanced loading state
  if (loading && !environmentalData) {
    return (
      <View className="flex-1 bg-black">
        <StatusBar barStyle="light-content" backgroundColor="#000000" />
        <SafeAreaView className="flex-1">
          <LinearGradient
            colors={['#000000', '#1a1a2e', '#16213e', '#0f172a']}
            className="flex-1"
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          >
            <LoadingSkeleton />
          </LinearGradient>
        </SafeAreaView>
      </View>
    );
  }

  // Error state
  if (error && !environmentalData) {
    return (
      <View className="flex-1 bg-black">
        <StatusBar barStyle="light-content" backgroundColor="#000000" />
        <SafeAreaView className="flex-1 justify-center items-center px-6">
          <LinearGradient
            colors={['#000000', '#1a1a2e', '#16213e']}
            className="flex-1 justify-center items-center"
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          >
            <MaterialCommunityIcons name="alert-circle-outline" size={64} color="#EF4444" />
            <Text className="text-white text-xl font-bold mt-4 text-center">
              Unable to Load Data
            </Text>
            <Text className="text-gray-400 text-center mt-2 mb-6">
              {error}
            </Text>
            <TouchableOpacity
              onPress={() => fetchData()}
              className="bg-purple-600 px-6 py-3 rounded-xl"
            >
              <Text className="text-white font-semibold">Try Again</Text>
            </TouchableOpacity>
          </LinearGradient>
        </SafeAreaView>
      </View>
    );
  }

  // Safe data extraction - always return valid numbers, never NaN
  const getSafeValue = (value: any, fallback: number): number => {
    // Check if value is a valid number
    if (typeof value === 'number' && !isNaN(value) && isFinite(value)) {
      return value;
    }

    // Try to parse string to number
    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      if (!isNaN(parsed) && isFinite(parsed)) {
        return parsed;
      }
    }

    // Always return fallback instead of NaN
    // console.log(`Using fallback value ${fallback} for invalid data:`, value);
    return fallback;
  };

  // Enhanced data processing with guaranteed valid values
  const weatherData = {
    temp: Math.round(getSafeValue(environmentalData!.current.temperature, 28)),
    high: environmentalData!.daily.length > 0 ?
      Math.round(getSafeValue(environmentalData!.daily[0].tempHigh, 31)) : 31,
    low: environmentalData!.daily.length > 0 ?
      Math.round(getSafeValue(environmentalData!.daily[0].tempLow, 25)) : 25,
    humidity: Math.round(getSafeValue(environmentalData!.current.humidity, 65)),
    pressure: Math.round(getSafeValue(environmentalData!.current.pressure, 1013)),
    windSpeed: Math.round(getSafeValue(environmentalData!.current.windSpeed, 10)),
    windDirection: getSafeValue(environmentalData!.current.windDirection, 180),
    uvIndex: getSafeValue(environmentalData!.current.uvIndex, 5),
    visibility: getSafeValue(environmentalData!.current.visibility, 10),
    dewPoint: Math.round(getSafeValue(environmentalData!.current.dewPoint, 20)),
    condition: getSafeValue(environmentalData!.current.temperature, 28) > 30 ? 'sunny' :
      getSafeValue(environmentalData!.current.cloudCover, 50) > 70 ? 'cloudy' : 'partly-cloudy',
    chanceOfRain: getSafeValue(environmentalData!.current.rainChance, 25),
    precipitation: getSafeValue(environmentalData!.current.precipitation, 0),
    cloudCover: getSafeValue(environmentalData!.current.cloudCover, 50),
    feelsLike: getSafeValue(environmentalData!.detailed.weatherDetails.feelsLike, 28),
    heatIndex: getSafeValue(environmentalData!.detailed.weatherDetails.heatIndex, 28),
    windChill: getSafeValue(environmentalData!.detailed.weatherDetails.windChill, 28),
    barometricTrend: environmentalData!.detailed.weatherDetails.barometricTrend || 'steady',
  };

  const co2Data = {
    current: getSafeValue(environmentalData!.current.co2, 450),
    status: getSafeValue(environmentalData!.current.co2, 450) < 400 ? 'Excellent' :
      getSafeValue(environmentalData!.current.co2, 450) < 600 ? 'Good' :
        getSafeValue(environmentalData!.current.co2, 450) < 1000 ? 'Moderate' : 'Poor',
    hourlyData: environmentalData!.hourly.map(h => getSafeValue(h.co2, 450)),
    times: environmentalData!.hourly.map(h => h.hour || '00:00')
  };

  const airQualityData = {
    current: getSafeValue(environmentalData!.current.aqi.value, 85),
    status: environmentalData!.current.aqi.category || 'Moderate',
    pm25: getSafeValue(environmentalData!.current.aqi.pm25, 25),
    pm10: getSafeValue(environmentalData!.current.aqi.pm10, 50),
    o3: getSafeValue(environmentalData!.current.aqi.o3, 80),
    no2: getSafeValue(environmentalData!.current.aqi.no2, 40),
    so2: getSafeValue(environmentalData!.current.aqi.so2, 20),
    co: getSafeValue(environmentalData!.current.aqi.co, 5),
    hourlyData: environmentalData!.hourly.map(h => getSafeValue(h.aqi, 85)),
    times: environmentalData!.hourly.map(h => h.hour || '00:00'),
    breakdown: environmentalData!.detailed.airQualityBreakdown,
  };

  // console.log('Home - Selected city:', selectedCity);
  // console.log('Home - AQI data for city:', airQualityData.current, airQualityData.hourlyData.slice(0, 5));

  // Use calculated environmental score from enhanced data
  const environmentalScore = getSafeValue(environmentalData!.detailed.environmentalHealth.overallScore, 75);

  return (
    <View className="flex-1 bg-black">
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      <SafeAreaView className="flex-1">
        {/* Dark Gradient Background */}
        <LinearGradient
          colors={['#000000', '#101725', '#0f172a']}
          className="absolute inset-0"
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          pointerEvents="none"
        />
        {/* Ambient Purple Overlay (lighter) */}
        <LinearGradient
          colors={['rgba(139, 92, 246, 0.12)', 'rgba(59, 130, 246, 0.08)', 'rgba(16, 185, 129, 0.04)', 'transparent']}
          style={{ position: 'absolute', width: '100%', height: '100%' }}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          pointerEvents="none"
        />
        {/* Subtle Vignette (reduced) */}
        <LinearGradient
          colors={['transparent', 'rgba(0, 0, 0, 0.08)', 'rgba(0, 0, 0, 0.15)']}
          style={{ position: 'absolute', width: '100%', height: '100%' }}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          pointerEvents="none"
        />

        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#8B5CF6"
              colors={['#8B5CF6', '#3B82F6']}
            />
          }
        >
          {/* Enhanced Header */}
          <View className="px-6 pt-4 pb-6">
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-1">
                <Text className="text-white text-2xl font-bold">
                  Good {currentDate.getHours() < 12 ? 'Morning' : currentDate.getHours() < 18 ? 'Afternoon' : 'Evening'}
                </Text>
                <Text className="text-gray-400 text-sm mt-1">
                  {formattedDate} • {formattedTime}
                </Text>
              </View>
              <View
                className="bg-gray-800/80 backdrop-blur-lg rounded-2xl px-4 py-2 border border-gray-600/50"
              >
                <View className="flex-row items-center">
                  <MaterialCommunityIcons name="map-marker" size={16} color="#8B5CF6" />
                  <Text className="text-white font-medium ml-2">{displayCityLabel}</Text>
                  {loading ? (
                    <Animated.View
                      style={{
                        transform: [
                          {
                            rotate: spinAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: ['0deg', '360deg'],
                            }),
                          },
                        ],
                      }}
                    >
                      <MaterialCommunityIcons name="loading" size={16} color="#8B5CF6" style={{ marginLeft: 8 }} />
                    </Animated.View>
                  ) : null}
                </View>
              </View>
            </View>

            {/* NCR search card removed as requested */}

            {/* Home Forecast Mock (UI-only, uses existing data) */}
            <HomeForecastMock
              forecast={{
                temperature: weatherData.temp,
                windSpeed: weatherData.windSpeed,
                humidity: weatherData.humidity,
              }}
              hourly={environmentalData!.hourly.map(h => ({
                hour: h.hour || '00:00',
                temperature: Math.round(getSafeValue(h.temperature, weatherData.temp)),
                windSpeed: Math.round(getSafeValue(h.windSpeed, weatherData.windSpeed)),
                rainChance: Math.round(getSafeValue(h.rainChance, weatherData.chanceOfRain)),
              }))}
              airQuality={{
                aqi: airQualityData.current,
                category: airQualityData.status,
                pm25: airQualityData.pm25,
                pm10: airQualityData.pm10,
              }}
              daily={environmentalData!.daily.map(d => ({
                date: d.date,
                tempHigh: Math.round(getSafeValue(d.tempHigh, weatherData.high)),
                tempLow: Math.round(getSafeValue(d.tempLow, weatherData.low)),
                aqi: Math.round(getSafeValue(d.aqi, airQualityData.current)),
              }))}
              atmosphere={{
                co2ppm: co2Data.current,
                status: co2Data.status,
                gases: {
                  no2: airQualityData.no2,
                  o3: airQualityData.o3,
                  so2: airQualityData.so2,
                  co: airQualityData.co,
                  co2: co2Data.current,
                },
              }}
            />
          </View>

          {/* Enhanced Widgets (avoid redundancy: Weather & AQI merged into HomeForecastMock) */}
          <View className="px-6 space-y-6">
            {/* Removed WeatherWidget and AQIWidget to match new card and avoid duplication */}

            {/* Atmosphere content moved into HomeForecastMock Atmosphere tab */}

            {/* Real-Time Metrics */}
            <RealTimeMetrics
              data={{
                temperature: getSafeValue(environmentalData!.current.temperature, 28),
                humidity: getSafeValue(environmentalData!.current.humidity, 65),
                pressure: getSafeValue(environmentalData!.current.pressure, 1013),
                windSpeed: getSafeValue(environmentalData!.current.windSpeed, 10),
                uvIndex: getSafeValue(environmentalData!.current.uvIndex, 5),
                visibility: getSafeValue(environmentalData!.current.visibility, 10),
                rainChance: getSafeValue(environmentalData!.current.rainChance, 25),
                co2: getSafeValue(environmentalData!.current.co2, 450),
                noise: getSafeValue(environmentalData!.current.noise, 55),
                lightPollution: getSafeValue(environmentalData!.current.lightPollution, 60),
                aqi: {
                  value: getSafeValue(environmentalData!.current.aqi.value, 85),
                  pm25: getSafeValue(environmentalData!.current.aqi.pm25, 25),
                  pm10: getSafeValue(environmentalData!.current.aqi.pm10, 50),
                  o3: getSafeValue(environmentalData!.current.aqi.o3, 80),
                  no2: getSafeValue(environmentalData!.current.aqi.no2, 40),
                },
              }}
              city={selectedCityLabel}
            />

            {/* Smart Insights and Quick Actions removed per request */}
          </View>
        </ScrollView>

        {/* City Dropdown removed: auto-location enforced */}
      </SafeAreaView>
    </View>
  );
}

// Enhanced Loading Skeleton Component
function LoadingSkeleton() {
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  const opacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <View className="flex-1 px-6 pt-4">
      {/* Header Skeleton */}
      <View className="mb-8">
        <Animated.View
          style={{ opacity }}
          className="h-8 bg-gray-800/60 rounded-lg mb-2 w-3/4"
        />
        <Animated.View
          style={{ opacity }}
          className="h-4 bg-gray-800/60 rounded-lg w-1/2"
        />
      </View>

      {/* Score Card Skeleton */}
      <Animated.View
        style={{ opacity }}
        className="h-32 bg-gray-900/70 rounded-3xl mb-6 border border-gray-800/30"
      />

      {/* Widget Skeletons */}
      {[1, 2, 3].map((index) => (
        <Animated.View
          key={index}
          style={{ opacity }}
          className="h-48 bg-gray-900/70 rounded-3xl mb-6 border border-gray-800/30"
        />
      ))}
    </View>
  );
}

// Enhanced Insight Tip Component
function InsightTip({ icon, title, description, color }: {
  icon: string;
  title: string;
  description: string;
  color: string;
}) {
  return (
    <View className="flex-row items-center bg-gray-700/30 p-4 rounded-2xl border border-gray-600/30">
      <View
        style={{ backgroundColor: color + '20' }}
        className="w-10 h-10 rounded-xl items-center justify-center mr-4"
      >
        <MaterialCommunityIcons name={icon as any} size={20} color={color} />
      </View>
      <View className="flex-1">
        <Text className="text-white font-semibold text-base">{title}</Text>
        <Text className="text-gray-400 text-sm mt-1">{description}</Text>
      </View>
    </View>
  );
}
