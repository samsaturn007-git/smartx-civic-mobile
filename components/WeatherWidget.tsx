import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

interface WeatherData {
  temp: number;
  high: number;
  low: number;
  humidity: number;
  pressure: number;
  windSpeed: number;
  windDirection: number;
  uvIndex: number;
  visibility: number;
  dewPoint: number;
  condition: string;
  chanceOfRain: number;
  precipitation: number;
  cloudCover: number;
  feelsLike: number;
  heatIndex: number;
  windChill: number;
  barometricTrend: 'rising' | 'falling' | 'steady';
}

interface WeatherWidgetProps {
  data: WeatherData;
  city: string;
}

const getWeatherIcon = (condition: string) => {
  switch (condition.toLowerCase()) {
    case 'sunny':
      return 'white-balance-sunny';
    case 'cloudy':
      return 'cloud-outline';
    case 'rainy':
      return 'weather-pouring';
    case 'snowy':
      return 'snowflake';
    default:
      return 'cloud-question';
  }
};

const getHumidityStatus = (humidity: number) => {
  if (humidity < 30) return { text: 'Low', color: '#EF4444' };
  if (humidity < 60) return { text: 'Optimal', color: '#22C55E' };
  return { text: 'High', color: '#3B82F6' };
};

export default function WeatherWidget({ data, city }: WeatherWidgetProps) {
  const [showDetails, setShowDetails] = useState(false);
  const router = useRouter();
  const { width } = Dimensions.get('window');

  // Animation refs
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const humidityAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const temperatureAnim = useRef(new Animated.Value(0)).current;
  const iconRotateAnim = useRef(new Animated.Value(0)).current;

  // Entry animation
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

    // Temperature counter animation with validation
    const safeTemp = typeof data.temp === 'number' && !isNaN(data.temp) && isFinite(data.temp) ? data.temp : 28;
    Animated.timing(temperatureAnim, {
      toValue: safeTemp,
      duration: 1500,
      useNativeDriver: false,
    }).start();

    // Icon rotation for sunny weather
    if (data.condition === 'sunny') {
      Animated.loop(
        Animated.timing(iconRotateAnim, {
          toValue: 1,
          duration: 8000,
          useNativeDriver: true,
        })
      ).start();
    }
  }, [data.temp, data.condition]);

  // Details toggle animation
  useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: showDetails ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();

    if (showDetails) {
      humidityAnim.setValue(0);
      Animated.sequence([
        Animated.delay(200),
        Animated.timing(humidityAnim, {
          toValue: typeof data.humidity === 'number' && !isNaN(data.humidity) && isFinite(data.humidity) ? data.humidity : 65,
          duration: 1200,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [showDetails, data.humidity]);

  // Pulse animation for extreme temperatures
  useEffect(() => {
    if (data.temp > 35 || data.temp < 5) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [data.temp]);

  // Interpolations
  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const humidityWidth = humidityAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const animatedTemperature = temperatureAnim.interpolate({
    inputRange: [0, data.temp],
    outputRange: [0, data.temp],
    extrapolate: 'clamp',
  });

  const iconRotate = iconRotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const humidityStatus = getHumidityStatus(data.humidity);

  // Enhanced press animations
  const onPressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.95,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0.8,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const onPressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Get gradient colors based on temperature
  const getTemperatureGradient = (temp: number) => {
    if (temp > 35) return ['#FF6B6B', '#FF8E53', '#FF6B9D'];
    if (temp > 25) return ['#4ECDC4', '#44A08D', '#093637'];
    if (temp > 15) return ['#667eea', '#764ba2', '#667eea'];
    return ['#74b9ff', '#0984e3', '#74b9ff'];
  };

  return (
    <Animated.View
      style={{
        transform: [
          { scale: scaleAnim },
          { scale: pulseAnim },
          { translateY: slideAnim }
        ],
        opacity: fadeAnim,
      }}
    >
      <LinearGradient
        colors={getTemperatureGradient(data.temp)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="w-full p-6 rounded-3xl mb-5 overflow-hidden"
        style={{ elevation: 8 }}
      >
        {/* Background Pattern */}
        <View className="absolute inset-0 opacity-10">
          <LinearGradient
            colors={['transparent', 'rgba(255,255,255,0.1)', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="flex-1"
          />
        </View>

        <TouchableOpacity
          onPress={() => setShowDetails(!showDetails)}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          className="flex-row justify-between items-center"
          activeOpacity={1}
        >
          <View className="flex-row items-center">
            <Animated.View
              style={{
                transform: [{ rotate: iconRotate }],
              }}
            >
              <MaterialCommunityIcons
                name={getWeatherIcon(data.condition)}
                size={56}
                color="white"
                style={{
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.3,
                  shadowRadius: 4,
                }}
              />
            </Animated.View>
            <View className="ml-6">
              <Animated.Text
                className="text-white text-5xl font-bold"
                style={{
                  textShadowColor: 'rgba(0,0,0,0.3)',
                  textShadowOffset: { width: 1, height: 1 },
                  textShadowRadius: 3,
                }}
              >
                {(() => {
                  const temp = Number(animatedTemperature);
                  if (isNaN(temp) || !isFinite(temp)) {
                    return '28'; // Show default temperature instead of NaN
                  }
                  return Math.round(temp);
                })()}°C
              </Animated.Text>
              <Text className="text-white/90 text-lg font-medium">{city}</Text>
              <Text className="text-white/70 text-sm capitalize">{data.condition}</Text>
            </View>
          </View>

          <View className="items-center">
            <Animated.View style={{ transform: [{ rotate }] }}>
              <MaterialCommunityIcons
                name="chevron-down"
                size={28}
                color="white"
              />
            </Animated.View>
            <Text className="text-white/70 text-xs mt-1">
              {showDetails ? 'Less' : 'More'}
            </Text>
          </View>
        </TouchableOpacity>

        {showDetails && (
          <Animated.View
            className="mt-8"
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            {/* Temperature & Feels Like */}
            <View className="flex-row justify-around mb-8">
              <EnhancedInfoItem
                icon="thermometer-low"
                label="Low"
                value={`${data.low}°C`}
                color="rgba(59, 130, 246, 0.9)"
                delay={0}
              />
              <EnhancedInfoItem
                icon="thermometer-high"
                label="High"
                value={`${data.high}°C`}
                color="rgba(239, 68, 68, 0.9)"
                delay={100}
              />
              <EnhancedInfoItem
                icon="thermometer"
                label="Feels Like"
                value={`${data.feelsLike}°C`}
                color="rgba(245, 158, 11, 0.9)"
                delay={200}
              />
              <EnhancedInfoItem
                icon="water-percent"
                label="Humidity"
                value={`${data.humidity}%`}
                color={humidityStatus.color}
                delay={300}
              />
            </View>

            {/* Enhanced Humidity Bar */}
            <View className="bg-white/10 backdrop-blur-lg p-6 rounded-3xl mb-6 border border-white/20">
              <View className="flex-row justify-between items-center mb-4">
                <Text className="text-white font-bold text-lg">Humidity Level</Text>
                <View className="bg-white/20 px-3 py-1 rounded-full">
                  <Text style={{ color: humidityStatus.color }} className="font-bold text-sm">
                    {humidityStatus.text}
                  </Text>
                </View>
              </View>

              <View className="h-6 bg-white/20 rounded-full overflow-hidden">
                <Animated.View
                  style={{
                    width: humidityWidth,
                    height: '100%',
                    borderRadius: 12,
                  }}
                >
                  <LinearGradient
                    colors={[humidityStatus.color, 'rgba(255,255,255,0.8)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="flex-1"
                  />
                </Animated.View>
              </View>

              <View className="flex-row justify-between mt-2">
                <Text className="text-white/60 text-xs">0%</Text>
                <Text className="text-white/60 text-xs">100%</Text>
              </View>
            </View>

            {/* Weather Details Grid */}
            <View className="flex-row flex-wrap justify-between">
              <EnhancedInfoCard
                icon="weather-windy-variant"
                label="Wind Speed"
                value={`${data.windSpeed} km/h`}
                delay={400}
                onPress={() => router.push({ pathname: '/wind-details', params: { city } })}
              />
              <EnhancedInfoCard
                icon="umbrella"
                label="Rain Chance"
                value={`${data.chanceOfRain}%`}
                delay={500}
              />
              <EnhancedInfoCard
                icon="sun-thermometer-outline"
                label="UV Index"
                value={`${data.uvIndex} ${data.uvIndex <= 2 ? 'Low' : data.uvIndex <= 5 ? 'Moderate' : data.uvIndex <= 7 ? 'High' : 'Very High'}`}
                delay={600}
              />
              <EnhancedInfoCard
                icon="gauge"
                label="Pressure"
                value={`${data.pressure} hPa`}
                delay={700}
              />
              <EnhancedInfoCard
                icon="eye"
                label="Visibility"
                value={`${data.visibility} km`}
                delay={800}
              />
              <EnhancedInfoCard
                icon="water-outline"
                label="Dew Point"
                value={`${data.dewPoint}°C`}
                delay={900}
              />
              <EnhancedInfoCard
                icon="weather-cloudy"
                label="Cloud Cover"
                value={`${data.cloudCover}%`}
                delay={1000}
              />
              <EnhancedInfoCard
                icon="compass"
                label="Wind Direction"
                value={`${data.windDirection}°`}
                delay={1100}
              />
            </View>
          </Animated.View>
        )}
      </LinearGradient>
    </Animated.View>
  );
}

// Enhanced Info Item with staggered animations
function EnhancedInfoItem({
  icon,
  label,
  value,
  color,
  delay = 0
}: {
  icon: string;
  label: string;
  value: string;
  color: string;
  delay?: number;
}) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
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
      className="items-center"
      style={{
        transform: [{ scale: scaleAnim }],
        opacity: fadeAnim,
      }}
    >
      <View
        className="w-16 h-16 rounded-2xl items-center justify-center mb-3"
        style={{ backgroundColor: color + '20' }}
      >
        <MaterialCommunityIcons name={icon as any} size={28} color={color} />
      </View>
      <Text className="text-white/80 text-sm font-medium">{label}</Text>
      <Text className="text-white font-bold text-lg">{value}</Text>
    </Animated.View>
  );
}

// Enhanced Info Card with animations
function EnhancedInfoCard({
  icon,
  label,
  value,
  delay = 0,
  onPress
}: {
  icon: string;
  label: string;
  value: string;
  delay?: number;
  onPress?: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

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

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={{
        transform: [{ scale: scaleAnim }, { scale: pressAnim }],
        opacity: fadeAnim,
        width: '48%',
        marginBottom: 12,
      }}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        className="bg-white/10 backdrop-blur-lg p-4 rounded-2xl border border-white/20"
        activeOpacity={1}
      >
        <View className="flex-row items-center">
          <View className="w-10 h-10 rounded-xl bg-white/20 items-center justify-center mr-3">
            <MaterialCommunityIcons name={icon as any} size={20} color="white" />
          </View>
          <View className="flex-1">
            <Text className="text-white/80 text-xs font-medium">{label}</Text>
            <Text className="text-white font-bold text-sm">{value}</Text>
          </View>
          {onPress && (
            <MaterialCommunityIcons name="chevron-right" size={16} color="white" />
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}
