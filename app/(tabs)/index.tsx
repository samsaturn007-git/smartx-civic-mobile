import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Animated, Dimensions, StatusBar, Modal } from 'react-native';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../providers/AuthProvider';
import { useCity } from '../../providers/CityProvider';
import AQIWidget from '../../components/AQIWidget';
import WeatherWidget from '../../components/WeatherWidget';
import CO2Widget from '../../components/CO2Widget';
import EnvironmentalScoreWidget from '../../components/EnvironmentalScoreWidget';
import EnhancedQuickActions from '../../components/EnhancedQuickActions';
import RealTimeMetrics from '../../components/RealTimeMetrics';
import { fetchEnhancedEnvironmentalData, type EnhancedEnvironmentalData } from '../../utils/enhancedEnvironmentalData';
import { subscribeToEnvironmentalUpdates } from '../../services/realTimeEnvironmentalService';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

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
  const [showCityDropdown, setShowCityDropdown] = useState(false);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const dropdownAnim = useRef(new Animated.Value(0)).current;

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

      const data = await fetchEnhancedEnvironmentalData(selectedCity);
      console.log('Fetched environmental data:', data);
      console.log('Temperature value:', data.current.temperature, typeof data.current.temperature);
      setEnvironmentalData(data);

      // Content is now always visible - no fade animations needed
    } catch (error) {
      console.error('Error fetching environmental data:', error);
      setError('Failed to load environmental data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [selectedCity, fadeAnim, slideAnim, headerOpacity]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Real-time data subscription
  useEffect(() => {
    if (!selectedCity) return;

    const unsubscribe = subscribeToEnvironmentalUpdates(selectedCity, async (realTimeData) => {
      try {
        // Convert real-time data to enhanced format and update state
        const enhancedData = await fetchEnhancedEnvironmentalData(selectedCity);
        setEnvironmentalData(enhancedData);
      } catch (error) {
        console.error('Error updating real-time data:', error);
      }
    });

    return unsubscribe;
  }, [selectedCity]);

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
    setShowCityDropdown(false);
    if (cityValue !== selectedCity) {
      setSelectedCity(cityValue);
      // Data will automatically refresh due to useEffect dependency on selectedCity
    }
  }, [selectedCity, setSelectedCity]);

  // Dropdown animation
  const toggleDropdown = useCallback(() => {
    if (showCityDropdown) {
      Animated.timing(dropdownAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setShowCityDropdown(false));
    } else {
      setShowCityDropdown(true);
      Animated.timing(dropdownAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [showCityDropdown, dropdownAnim]);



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
    console.log(`Using fallback value ${fallback} for invalid data:`, value);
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

  console.log('Home - Selected city:', selectedCity);
  console.log('Home - AQI data for city:', airQualityData.current, airQualityData.hourlyData.slice(0, 5));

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
              <TouchableOpacity
                onPress={toggleDropdown}
                className="bg-gray-800/80 backdrop-blur-lg rounded-2xl px-4 py-2 border border-gray-600/50"
                activeOpacity={0.7}
              >
                <View className="flex-row items-center">
                  <MaterialCommunityIcons name="map-marker" size={16} color="#8B5CF6" />
                  <Text className="text-white font-medium ml-2">{selectedCityLabel}</Text>
                  {loading && !showCityDropdown ? (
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
                  ) : (
                    <MaterialCommunityIcons
                      name={showCityDropdown ? "chevron-up" : "chevron-down"}
                      size={16}
                      color="#8B5CF6"
                      style={{ marginLeft: 8 }}
                    />
                  )}
                </View>
              </TouchableOpacity>
            </View>

            {/* Enhanced Environmental Score Widget */}
            <EnvironmentalScoreWidget
              score={environmentalScore}
              aqi={airQualityData.current}
              co2={co2Data.current}
              temperature={weatherData.temp}
            />
          </View>

          {/* Enhanced Widgets */}
          <View className="px-6 space-y-6">
            {/* Weather Widget */}
            <View className="shadow-2xl shadow-purple-500/20">
              <WeatherWidget data={weatherData} city={selectedCity} />
            </View>

            {/* AQI Widget */}
            <View className="shadow-2xl shadow-blue-500/20">
              <AQIWidget data={airQualityData} city={selectedCity} />
            </View>

            {/* CO2 Widget */}
            <View className="shadow-2xl shadow-green-500/20">
              <CO2Widget data={co2Data} city={selectedCity} />
            </View>

            {/* Real-Time Metrics */}
            <RealTimeMetrics
              data={{
                temperature: getSafeValue(environmentalData.current.temperature, 28),
                humidity: getSafeValue(environmentalData.current.humidity, 65),
                pressure: getSafeValue(environmentalData.current.pressure, 1013),
                windSpeed: getSafeValue(environmentalData.current.windSpeed, 10),
                uvIndex: getSafeValue(environmentalData.current.uvIndex, 5),
                visibility: getSafeValue(environmentalData.current.visibility, 10),
                rainChance: getSafeValue(environmentalData.current.rainChance, 25),
                co2: getSafeValue(environmentalData.current.co2, 450),
                noise: getSafeValue(environmentalData.current.noise, 55),
                lightPollution: getSafeValue(environmentalData.current.lightPollution, 60),
                aqi: {
                  value: getSafeValue(environmentalData.current.aqi.value, 85),
                  pm25: getSafeValue(environmentalData.current.aqi.pm25, 25),
                  pm10: getSafeValue(environmentalData.current.aqi.pm10, 50),
                  o3: getSafeValue(environmentalData.current.aqi.o3, 80),
                  no2: getSafeValue(environmentalData.current.aqi.no2, 40),
                },
              }}
              city={selectedCityLabel}
            />

            {/* Enhanced Smart Insights */}
            <View className="bg-gray-800/40 backdrop-blur-lg p-6 rounded-3xl border border-gray-700/30 mt-6">
              <View className="flex-row items-center mb-4">
                <MaterialCommunityIcons name="lightbulb-on" size={24} color="#8B5CF6" />
                <Text className="text-white font-bold text-lg ml-3">Smart Insights</Text>
              </View>
              <View className="space-y-3">
                {environmentalData!.current.co2 > 1000 ? (
                  <InsightTip
                    icon="window-maximize"
                    title="Ventilation Alert"
                    description="CO₂ levels are high. Open windows for fresh air."
                    color="#EF4444"
                  />
                ) : null}
                {environmentalData!.current.humidity > 60 ? (
                  <InsightTip
                    icon="water-percent"
                    title="Humidity Check"
                    description="High humidity detected. Consider dehumidification."
                    color="#3B82F6"
                  />
                ) : null}
                <InsightTip
                  icon="leaf"
                  title="Eco-Friendly Living"
                  description="Maintain optimal conditions for energy efficiency."
                  color="#22C55E"
                />
              </View>
            </View>

            {/* Enhanced Quick Actions Component */}
            <EnhancedQuickActions />
          </View>
        </ScrollView>

        {/* City Dropdown Modal */}
        <Modal
          visible={showCityDropdown}
          transparent={true}
          animationType="none"
          onRequestClose={() => setShowCityDropdown(false)}
        >
          <TouchableOpacity
            className="flex-1 bg-black/50"
            activeOpacity={1}
            onPress={() => setShowCityDropdown(false)}
          >
            <View className="flex-1 justify-start pt-20 px-6">
              <Animated.View
                style={{
                  opacity: dropdownAnim,
                  transform: [
                    {
                      translateY: dropdownAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-20, 0],
                      }),
                    },
                    {
                      scale: dropdownAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.95, 1],
                      }),
                    },
                  ],
                }}
                className="bg-gray-800 backdrop-blur-lg rounded-3xl border border-gray-600/70 overflow-hidden"
                style={{ backgroundColor: 'rgba(31, 41, 55, 0.98)' }}
              >
                <LinearGradient
                  colors={['rgba(139, 92, 246, 0.1)', 'rgba(59, 130, 246, 0.05)', 'transparent']}
                  className="absolute inset-0"
                />

                {/* Dropdown Header */}
                <View className="px-6 py-4 border-b border-gray-600/50">
                  <Text className="text-white text-lg font-bold">Select City</Text>
                  <Text className="text-gray-300 text-sm mt-1">Choose your location for environmental data</Text>
                </View>

                {/* City Options */}
                <ScrollView className="max-h-80">
                  {cities.map((city) => (
                    <TouchableOpacity
                      key={city.value}
                      onPress={() => handleCitySelect(city.value)}
                      className={`px-6 py-4 border-b border-gray-600/30 ${
                        city.value === selectedCity ? 'bg-purple-600/30' : ''
                      }`}
                      style={city.value === selectedCity ? { backgroundColor: 'rgba(139, 92, 246, 0.3)' } : {}}
                      activeOpacity={0.7}
                    >
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center">
                          <MaterialCommunityIcons
                            name="map-marker"
                            size={20}
                            color={city.value === selectedCity ? "#8B5CF6" : "#6B7280"}
                          />
                          <Text
                            className={`ml-3 text-lg font-medium ${
                              city.value === selectedCity ? 'text-purple-400' : 'text-white'
                            }`}
                          >
                            {city.label}
                          </Text>
                        </View>
                        {city.value === selectedCity && (
                          <MaterialCommunityIcons name="check-circle" size={20} color="#8B5CF6" />
                        )}
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </Animated.View>
            </View>
          </TouchableOpacity>
        </Modal>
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
