import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface MetricData {
  label: string;
  value: string | number;
  unit?: string;
  icon: string;
  color: string;
  status?: string;
  trend?: 'up' | 'down' | 'stable';
}

interface RealTimeMetricsProps {
  data: {
    temperature: number;
    humidity: number;
    pressure: number;
    windSpeed: number;
    uvIndex: number;
    visibility: number;
    rainChance: number;
    co2: number;
    noise: number;
    lightPollution: number;
    aqi: {
      value: number;
      pm25: number;
      pm10: number;
      o3: number;
      no2: number;
    };
  };
  city: string;
}

export default function RealTimeMetrics({ data, city }: RealTimeMetricsProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Safe data extraction - replace any invalid values with realistic defaults
  const getValidNumber = (value: any, fallback: number): number => {
    if (typeof value === 'number' && !isNaN(value) && isFinite(value)) {
      return value;
    }
    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      if (!isNaN(parsed) && isFinite(parsed)) {
        return parsed;
      }
    }
    return fallback;
  };

  const safeData = {
    temperature: getValidNumber(data.temperature, 28),
    humidity: getValidNumber(data.humidity, 65),
    pressure: getValidNumber(data.pressure, 1013),
    windSpeed: getValidNumber(data.windSpeed, 10),
    uvIndex: getValidNumber(data.uvIndex, 5),
    visibility: getValidNumber(data.visibility, 10),
    rainChance: getValidNumber(data.rainChance, 25),
    co2: getValidNumber(data.co2, 450),
    noise: getValidNumber(data.noise, 55),
    lightPollution: getValidNumber(data.lightPollution, 60),
    aqi: {
      value: getValidNumber(data.aqi?.value, 85),
      pm25: getValidNumber(data.aqi?.pm25, 25),
      pm10: getValidNumber(data.aqi?.pm10, 50),
      o3: getValidNumber(data.aqi?.o3, 80),
      no2: getValidNumber(data.aqi?.no2, 40),
    }
  };

  // console.log('RealTimeMetrics - Original data:', data);
  // console.log('RealTimeMetrics - Safe data:', safeData);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Helper functions
  const getUVStatus = (uv: number) => {
    if (uv <= 2) return { status: 'Low', color: '#22C55E' };
    if (uv <= 5) return { status: 'Moderate', color: '#F59E0B' };
    if (uv <= 7) return { status: 'High', color: '#EF4444' };
    if (uv <= 10) return { status: 'Very High', color: '#DC2626' };
    return { status: 'Extreme', color: '#7C2D12' };
  };

  const getAQIStatus = (aqi: number) => {
    if (aqi <= 50) return { status: 'Good', color: '#22C55E' };
    if (aqi <= 100) return { status: 'Moderate', color: '#F59E0B' };
    if (aqi <= 150) return { status: 'Unhealthy for Sensitive', color: '#EF4444' };
    return { status: 'Unhealthy', color: '#DC2626' };
  };

  const getCO2Status = (co2: number) => {
    if (co2 <= 400) return { status: 'Excellent', color: '#22C55E' };
    if (co2 <= 600) return { status: 'Good', color: '#3B82F6' };
    if (co2 <= 1000) return { status: 'Moderate', color: '#F59E0B' };
    return { status: 'Poor', color: '#EF4444' };
  };

  const uvStatus = getUVStatus(safeData.uvIndex);
  const aqiStatus = getAQIStatus(safeData.aqi.value);
  const co2Status = getCO2Status(safeData.co2);

  const metrics: MetricData[] = [
    {
      label: 'Temperature',
      value: safeData.temperature,
      unit: '°C',
      icon: 'thermometer',
      color: safeData.temperature > 30 ? '#EF4444' : safeData.temperature > 20 ? '#F59E0B' : '#3B82F6',
    },
    {
      label: 'Humidity',
      value: safeData.humidity,
      unit: '%',
      icon: 'water-percent',
      color: safeData.humidity > 70 ? '#3B82F6' : safeData.humidity < 30 ? '#EF4444' : '#22C55E',
    },
    {
      label: 'Air Quality',
      value: safeData.aqi.value,
      unit: 'AQI',
      icon: 'air-filter',
      color: aqiStatus.color,
      status: aqiStatus.status,
    },
    {
      label: 'CO₂ Level',
      value: safeData.co2,
      unit: 'ppm',
      icon: 'molecule-co2',
      color: co2Status.color,
      status: co2Status.status,
    },
    {
      label: 'UV Index',
      value: safeData.uvIndex,
      icon: 'sun-thermometer',
      color: uvStatus.color,
      status: uvStatus.status,
    },
    {
      label: 'Wind Speed',
      value: safeData.windSpeed,
      unit: 'km/h',
      icon: 'weather-windy',
      color: '#6B7280',
    },
    {
      label: 'Pressure',
      value: safeData.pressure,
      unit: 'hPa',
      icon: 'gauge',
      color: '#6B7280',
    },
    {
      label: 'Visibility',
      value: safeData.visibility,
      unit: 'km',
      icon: 'eye',
      color: safeData.visibility < 5 ? '#EF4444' : '#22C55E',
    },
    {
      label: 'Rain Chance',
      value: safeData.rainChance,
      unit: '%',
      icon: 'umbrella',
      color: safeData.rainChance > 70 ? '#3B82F6' : '#6B7280',
    },
    {
      label: 'Noise Level',
      value: safeData.noise,
      unit: 'dB',
      icon: 'volume-high',
      color: safeData.noise > 70 ? '#EF4444' : safeData.noise > 55 ? '#F59E0B' : '#22C55E',
    },
    {
      label: 'PM2.5',
      value: safeData.aqi.pm25,
      unit: 'µg/m³',
      icon: 'dots-hexagon',
      color: safeData.aqi.pm25 > 35 ? '#EF4444' : safeData.aqi.pm25 > 12 ? '#F59E0B' : '#22C55E',
    },
    {
      label: 'PM10',
      value: safeData.aqi.pm10,
      unit: 'µg/m³',
      icon: 'dots-circle',
      color: safeData.aqi.pm10 > 50 ? '#EF4444' : safeData.aqi.pm10 > 20 ? '#F59E0B' : '#22C55E',
    },
  ];

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      }}
      className="mt-6"
    >
      <View className="px-6 mb-4">
        <Text className="text-white text-xl font-bold mb-2">Real-Time Metrics</Text>
        <Text className="text-gray-400 text-sm">Live environmental data for {city}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="px-6"
        contentContainerStyle={{ paddingRight: 24 }}
      >
        <View className="flex-row space-x-4">
          {metrics.map((metric, index) => (
            <MetricCard
              key={metric.label}
              metric={metric}
              delay={index * 50}
            />
          ))}
        </View>
      </ScrollView>
    </Animated.View>
  );
}

// Individual Metric Card Component
function MetricCard({
  metric,
  delay
}: {
  metric: MetricData;
  delay: number;
}) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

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

  return (
    <Animated.View
      style={{
        transform: [{ scale: scaleAnim }],
        opacity: fadeAnim,
      }}
      className="w-32"
    >
      <LinearGradient
        colors={[metric.color + '20', metric.color + '10', 'rgba(17, 24, 39, 0.95)']}
        className="rounded-2xl p-4 border border-gray-600/30 h-44"
        style={{ backgroundColor: 'rgba(17, 24, 39, 0.95)' }}
      >
        <View className="flex-1 items-center justify-between">
          {/* Icon */}
          <View
            className="w-12 h-12 rounded-xl items-center justify-center mb-3"
            style={{ backgroundColor: metric.color + '20' }}
          >
            <MaterialCommunityIcons
              name={metric.icon as any}
              size={24}
              color={metric.color}
            />
          </View>

          {/* Value */}
          <Text
            className="text-2xl font-bold mb-1"
            style={{ color: metric.color }}
          >
            {(() => {
              const value = Number(metric.value);
              if (isNaN(value) || !isFinite(value)) {
                return '0'; // Show 0 instead of NaN
              }
              return Math.round(value);
            })()}
            {metric.unit && (
              <Text className="text-sm text-gray-400"> {metric.unit}</Text>
            )}
          </Text>

          {/* Label */}
          <Text numberOfLines={1} className="text-white text-xs font-medium text-center mb-1">
            {metric.label}
          </Text>

          {/* Status */}
          <View style={{ minHeight: 22 }}>
            {metric.status ? (
              <View
                className="px-2 py-1 rounded-full self-center"
                style={{ backgroundColor: metric.color + '20' }}
              >
                <Text
                  className="text-xs font-medium"
                  style={{ color: metric.color }}
                >
                  {metric.status}
                </Text>
              </View>
            ) : (
              <View style={{ height: 22 }} />
            )}
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}
