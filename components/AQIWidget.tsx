import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Dimensions, Animated, Platform } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface AQIWidgetProps {
  data: {
    current: number;
    status: string;
    pm25: number;
    pm10: number;
    o3: number;
    no2: number;
    so2: number;
    co: number;
    hourlyData: number[];
    times: string[];
    breakdown?: {
      pm25: { value: number; status: string; };
      pm10: { value: number; status: string; };
      o3: { value: number; status: string; };
      no2: { value: number; status: string; };
      so2: { value: number; status: string; };
      co: { value: number; status: string; };
    };
    prediction?: {
      nextHour: number;
      nextDay: number;
      confidence: number;
    };
  };
  city: string;
}

export default function AQIWidget({ data, city }: AQIWidgetProps) {
  const router = useRouter();
  const width = Dimensions.get('window').width - 40;
  const [showChart, setShowChart] = useState(true); // Show chart by default
  const [chartKey, setChartKey] = useState(0); // Force chart re-render

  // Validate AQI data - always return valid numbers, never NaN
  const validateAQIValue = (value: any, fallback: number): number => {
    // Handle number values
    if (typeof value === 'number') {
      if (isNaN(value) || !isFinite(value)) {
        console.log(`Invalid AQI number ${value}, using fallback ${fallback}`);
        return fallback;
      }
      return Math.round(value);
    }

    // Handle string values
    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      if (isNaN(parsed) || !isFinite(parsed)) {
        console.log(`Invalid AQI string "${value}", using fallback ${fallback}`);
        return fallback;
      }
      return Math.round(parsed);
    }

    // Handle null, undefined, or other types
    console.log(`Invalid AQI value type ${typeof value}, using fallback ${fallback}`);
    return fallback;
  };

  // Create safe data object with validated values
  const safeData = {
    current: validateAQIValue(data.current, 85),
    status: data.status || 'Moderate',
    pm25: validateAQIValue(data.pm25, 25),
    pm10: validateAQIValue(data.pm10, 50),
    o3: validateAQIValue(data.o3, 80),
    no2: validateAQIValue(data.no2, 40),
    so2: validateAQIValue(data.so2, 20),
    co: validateAQIValue(data.co, 5),
    hourlyData: data.hourlyData.map(value => validateAQIValue(value, 85)),
    times: data.times || Array.from({ length: 12 }, (_, i) => `${i}:00`),
    breakdown: data.breakdown,
    prediction: data.prediction,
  };

  console.log('AQI Widget - City:', city);
  console.log('AQI Widget - Raw data:', data);
  console.log('AQI Widget - Safe data:', safeData);
  console.log('AQI Widget - Hourly data:', safeData.hourlyData);

  // Helper function to get AQI color
  const getAQIColor = (aqi: number) => {
    const validAqi = validateAQIValue(aqi, 85);
    if (validAqi <= 50) return '#22C55E'; // Good - Green
    if (validAqi <= 100) return '#F59E0B'; // Moderate - Yellow
    if (validAqi <= 150) return '#EF4444'; // Unhealthy for Sensitive - Red
    if (validAqi <= 200) return '#DC2626'; // Unhealthy - Dark Red
    if (validAqi <= 300) return '#7C2D12'; // Very Unhealthy - Brown
    return '#4C1D95'; // Hazardous - Purple
  };

  // Format time labels for better readability
  const formatTimeLabels = (times: string[]) => {
    return times.map(time => {
      const hour = parseInt(time.split(':')[0]);
      if (hour === 0) return '12AM';
      if (hour === 12) return '12PM';
      if (hour < 12) return `${hour}AM`;
      return `${hour - 12}PM`;
    });
  };

  // Get current hour index for highlighting
  const currentHour = new Date().getHours();
  const currentIndex = safeData.times.findIndex(time => {
    const timeHour = parseInt(time.split(':')[0]);
    return timeHour === currentHour;
  });

  // Animation refs
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const chartOpacity = useRef(new Animated.Value(0)).current;
  const chartScale = useRef(new Animated.Value(0.9)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const aqiCounterAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Entry animations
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

    // AQI counter animation
    Animated.timing(aqiCounterAnim, {
      toValue: safeData.current,
      duration: 2000,
      useNativeDriver: false,
    }).start();

    // Progress circle animation
    Animated.timing(progressAnim, {
      toValue: safeData.current / 500, // Assuming max AQI of 500
      duration: 2500,
      useNativeDriver: false,
    }).start();
  }, [safeData.current, city]);

  // Chart animation
  useEffect(() => {
    if (showChart) {
      Animated.parallel([
        Animated.timing(chartOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(chartScale, {
          toValue: 1,
          tension: 80,
          friction: 8,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [showChart]);

  // Pulse animation for poor air quality
  useEffect(() => {
    if (safeData.current > 150) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [safeData.current, city]);

  // Force chart re-render when city or data changes
  useEffect(() => {
    console.log('AQI Widget - City changed, updating chart for:', city);
    setChartKey(prev => prev + 1);
  }, [city, safeData.current, safeData.hourlyData]);

  const getStatusColor = (value: number) => {
    if (value <= 50) return '#4CAF50';
    if (value <= 100) return '#FFC107';
    if (value <= 150) return '#FF9800';
    return '#F44336';
  };

  const statusColor = getAQIColor(safeData.current);

  return (
    <Animated.View
      style={{
        transform: [{ scale: scaleAnim }],
        width: '100%',
      }}
    >
      <TouchableOpacity
        onPress={() => router.push({ pathname: '/air-quality', params: { city } })}
        activeOpacity={1}
      >
        <View
          className="rounded-3xl overflow-hidden bg-ambient-purple/30 border border-digital-blue/20 backdrop-blur-lg"
        >
          {/* Header */}
          <View className="px-6 pt-6 flex-row justify-between items-center mb-3">
            <View>
              <Text className="text-white font-semibold text-xl">Air Quality</Text>
              <View className="flex-row items-center">
                <Text className="text-gray-300 text-sm">{city.charAt(0).toUpperCase() + city.slice(1)}</Text>
                <View
                  className="ml-2 px-2 py-1 rounded-full"
                  style={{ backgroundColor: getAQIColor(safeData.current) + '20' }}
                >
                  <Text
                    className="text-xs font-medium"
                    style={{ color: getAQIColor(safeData.current) }}
                  >
                    LIVE
                  </Text>
                </View>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => setShowChart(!showChart)}
              className="flex-row items-center"
            >
              <MaterialCommunityIcons name="air-filter" size={32} color="#8B5CF6" />
              <MaterialCommunityIcons
                name={showChart ? "chevron-up" : "chevron-down"}
                size={20}
                color="#8B5CF6"
                style={{ marginLeft: 4 }}
              />
            </TouchableOpacity>
          </View>

          {/* Chart */}
          <View className="mb-4">
            <Animated.View
              style={{
                opacity: chartOpacity,
                transform: [{ scale: chartScale }]
              }}
            >
              <LineChart
                key={`aqi-chart-${city}-${chartKey}`} // Force re-render when city changes
                data={{
                  labels: formatTimeLabels(safeData.times.slice(-12)), // Show last 12 hours
                  datasets: [{
                    data: safeData.hourlyData.slice(-12),
                    color: (opacity = 1) => {
                      const avgAqi = safeData.hourlyData.reduce((a, b) => a + b, 0) / safeData.hourlyData.length;
                      const color = getAQIColor(avgAqi);
                      const rgb = color.replace('#', '');
                      const r = parseInt(rgb.substr(0, 2), 16);
                      const g = parseInt(rgb.substr(2, 2), 16);
                      const b = parseInt(rgb.substr(4, 2), 16);
                      return `rgba(${r}, ${g}, ${b}, ${opacity})`;
                    },
                    strokeWidth: 3
                  }]
                }}
                width={width}
                height={200}
                withDots={true}
                withInnerLines={true}
                withOuterLines={false}
                withVerticalLabels={true}
                withHorizontalLabels={true}
                chartConfig={{
                  backgroundColor: 'transparent',
                  backgroundGradientFrom: 'transparent',
                  backgroundGradientTo: 'transparent',
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(156, 163, 175, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(209, 213, 219, ${opacity})`,
                  propsForDots: {
                    r: "6",
                    strokeWidth: "2",
                    stroke: getAQIColor(safeData.current),
                    fill: "#1F2937"
                  },
                  propsForBackgroundLines: {
                    strokeWidth: 1,
                    stroke: 'rgba(75, 85, 99, 0.3)',
                    strokeDasharray: '5,5'
                  },
                  propsForLabels: {
                    fontSize: 11,
                    fill: '#D1D5DB'
                  },
                  formatYLabel: (value) => {
                    const num = parseFloat(value);
                    if (isNaN(num) || !isFinite(num)) {
                      return '0';
                    }
                    return `${Math.round(num)}`;
                  },
                  formatXLabel: (value) => value,
                }}
                bezier
                style={{
                  paddingRight: 0,
                  borderRadius: 16,
                }}
                decorator={() => {
                  // Highlight current hour if available
                  if (currentIndex >= 0 && currentIndex < 12) {
                    const x = (currentIndex * (width - 60)) / 11 + 30;
                    return (
                      <View
                        style={{
                          position: 'absolute',
                          left: x - 2,
                          top: 0,
                          width: 4,
                          height: 200,
                          backgroundColor: getAQIColor(safeData.current),
                          opacity: 0.3,
                          borderRadius: 2,
                        }}
                      />
                    );
                  }
                  return null;
                }}
              />
            </Animated.View>

            {/* AQI Level Legend */}
            <View className="mt-4 px-2">
              <Text className="text-gray-400 text-xs mb-2 text-center">AQI Levels</Text>
              <View className="flex-row justify-between items-center">
                <AQILevelIndicator level="Good" color="#22C55E" range="0-50" />
                <AQILevelIndicator level="Moderate" color="#F59E0B" range="51-100" />
                <AQILevelIndicator level="Unhealthy" color="#EF4444" range="101-150" />
                <AQILevelIndicator level="Hazardous" color="#7C2D12" range="151+" />
              </View>
            </View>
          </View>

          {/* Status and Prediction */}
          <View className="px-6 pb-6">
            {/* Current AQI */}
            <View className="flex-row items-center justify-between">
              <View
                style={{ backgroundColor: `${getAQIColor(safeData.current)}30` }}
                className="px-5 py-2 rounded-full"
              >
                <Text style={{ color: getAQIColor(safeData.current) }} className="font-bold text-xl">
                  {safeData.current}
                </Text>
              </View>
              <View className="flex-row items-center">
                <View
                  style={{ backgroundColor: getAQIColor(safeData.current) }}
                  className="w-3.5 h-3.5 rounded-full mr-2"
                />
                <Text className="text-light-text text-lg">{safeData.status}</Text>
              </View>
            </View>

            {/* Pollutant Breakdown */}
            <View className="mt-5 bg-dark-bg/50 rounded-lg p-4">
              <Text className="text-light-text/80 text-sm mb-3">Pollutant Breakdown</Text>
              <View className="space-y-2">
                <PollutantItem label="PM2.5" value={safeData.pm25} unit="µg/m³" status={safeData.breakdown?.pm25?.status || 'Moderate'} />
                <PollutantItem label="PM10" value={safeData.pm10} unit="µg/m³" status={safeData.breakdown?.pm10?.status || 'Moderate'} />
                <PollutantItem label="Ozone" value={safeData.o3} unit="µg/m³" status={safeData.breakdown?.o3?.status || 'Moderate'} />
                <PollutantItem label="NO₂" value={safeData.no2} unit="µg/m³" status={safeData.breakdown?.no2?.status || 'Moderate'} />
              </View>
            </View>

            {/* Prediction */}
            {safeData.prediction && (
              <View className="mt-4 bg-dark-bg/50 rounded-lg p-4">
                <Text className="text-light-text/80 text-sm mb-2">AI Prediction</Text>
                <View className="flex-row justify-between">
                  <View>
                    <Text className="text-light-text/60 text-xs">Next Hour</Text>
                    <Text className="text-light-text font-semibold text-base">
                      {validateAQIValue(safeData.prediction.nextHour, 85)} AQI
                    </Text>
                  </View>
                  <View>
                    <Text className="text-light-text/60 text-xs">Next Day</Text>
                    <Text className="text-light-text font-semibold text-base">
                      {validateAQIValue(safeData.prediction.nextDay, 85)} AQI
                    </Text>
                  </View>
                  <View>
                    <Text className="text-light-text/60 text-xs">Confidence</Text>
                    <Text className="text-light-text font-semibold text-base">
                      {Math.round((safeData.prediction.confidence || 0.8) * 100)}%
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* Interaction Hint */}
          <View className="flex-row items-center justify-center py-4 px-4 bg-digital-blue/10">
            <Text className="text-digital-blue/80 text-xs font-bold tracking-wider">TAP FOR MORE DETAILS</Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// AQI Level Indicator Component
function AQILevelIndicator({
  level,
  color,
  range
}: {
  level: string;
  color: string;
  range: string;
}) {
  return (
    <View className="items-center">
      <View
        className="w-3 h-3 rounded-full mb-1"
        style={{ backgroundColor: color }}
      />
      <Text className="text-gray-300 text-xs font-medium">{level}</Text>
      <Text className="text-gray-500 text-xs">{range}</Text>
    </View>
  );
}

// Pollutant Item Component
function PollutantItem({
  label,
  value,
  unit,
  status
}: {
  label: string;
  value: number;
  unit: string;
  status: string;
}) {
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'good': return '#22C55E';
      case 'moderate': return '#F59E0B';
      case 'unhealthy for sensitive': return '#EF4444';
      case 'unhealthy': return '#DC2626';
      default: return '#9CA3AF';
    }
  };

  const statusColor = getStatusColor(status);

  return (
    <View className="flex-row items-center justify-between py-1">
      <View className="flex-row items-center">
        <View
          className="w-2 h-2 rounded-full mr-3"
          style={{ backgroundColor: statusColor }}
        />
        <Text className="text-gray-300 text-sm font-medium">{label}</Text>
      </View>
      <View className="flex-row items-center">
        <Text className="text-white text-sm font-semibold mr-1">
          {(() => {
            const num = Number(value);
            if (isNaN(num) || !isFinite(num)) {
              return '0'; // Show 0 instead of NaN
            }
            return Math.round(num);
          })()}
        </Text>
        <Text className="text-gray-400 text-xs">{unit}</Text>
      </View>
    </View>
  );
}
