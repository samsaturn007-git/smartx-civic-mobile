import React from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

interface WeatherData {
  temp: number;
  high: number;
  low: number;
  humidity: number;
  condition: string;
  chanceOfRain: number;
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
  const [showDetails, setShowDetails] = React.useState(false);
  const rotateAnim = React.useRef(new Animated.Value(0)).current;
  const humidityAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: showDetails ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();

    if (showDetails) {
      humidityAnim.setValue(0);
      Animated.timing(humidityAnim, {
        toValue: data.humidity,
        duration: 1000,
        useNativeDriver: false,
      }).start();
    }
  }, [showDetails, data.humidity]);

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const humidityWidth = humidityAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const humidityStatus = getHumidityStatus(data.humidity);

  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const router = useRouter();

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <View className="w-full bg-ambient-purple/30 p-6 rounded-3xl mb-5 backdrop-blur-lg border border-digital-blue/20">
        <TouchableOpacity
          onPress={() => setShowDetails(!showDetails)}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          className="flex-row justify-between items-center"
        >
          <View className="flex-row items-center">
            <MaterialCommunityIcons
              name={getWeatherIcon(data.condition)}
              size={48}
              color="#highlight"
            />
            <View className="ml-5">
              <Text className="text-light-text text-4xl font-bold">{data.temp}°C</Text>
              <Text className="text-light-text/80">{city}</Text>
            </View>
          </View>
          <Animated.View style={{ transform: [{ rotate }] }}>
            <MaterialCommunityIcons
              name="chevron-down"
              size={32}
              color="#light-text/80"
            />
          </Animated.View>
        </TouchableOpacity>

        {showDetails && (
          <View className="mt-7">
            <View className="flex-row justify-around mb-7">
              <InfoItem icon="thermometer-low" label="Low" value={`${data.low}°C`} color="#3B82F6" />
              <InfoItem icon="thermometer-high" label="High" value={`${data.high}°C`} color="#EF4444" />
              <InfoItem icon="water-percent" label="Humidity" value={`${data.humidity}%`} color={humidityStatus.color} />
            </View>

            <View className="bg-dark-bg/50 p-5 rounded-2xl">
              <View className="flex-row justify-between items-center mb-2">
                <Text className="text-light-text/80 font-semibold">Humidity</Text>
                <Text style={{ color: humidityStatus.color }} className="font-bold text-lg">{humidityStatus.text}</Text>
              </View>
              <View className="h-4 bg-light-text/20 rounded-full overflow-hidden">
                <Animated.View
                  style={{
                    width: humidityWidth,
                    height: '100%',
                    borderRadius: 8,
                  }}
                >
                  <LinearGradient
                    colors={[humidityStatus.color, '#8A2BE2']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ flex: 1 }}
                  />
                </Animated.View>
              </View>
            </View>

            <View className="mt-5 grid grid-cols-2 gap-4">
              <InfoCard icon="weather-windy-variant" label="Wind" value="12 km/h" onPress={() => router.push({ pathname: '/wind-details', params: { city } })} />
              <InfoCard icon="umbrella" label="Chance of Rain" value={`${data.chanceOfRain}%`} />
              <InfoCard icon="sun-thermometer-outline" label="UV Index" value="5" />
              <InfoCard icon="gauge" label="Pressure" value="1012 hPa" />
            </View>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

function InfoItem({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  return (
    <View className="items-center">
      <MaterialCommunityIcons name={icon as any} size={32} color={color} />
      <Text className="text-light-text/80 mt-2">{label}</Text>
      <Text className="text-light-text font-bold text-xl">{value}</Text>
    </View>
  );
}

function InfoCard({ icon, label, value, onPress }: { icon: string; label: string; value: string; onPress?: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} className="bg-dark-bg/50 p-4 rounded-2xl flex-row items-center">
      <MaterialCommunityIcons name={icon as any} size={28} color="#light-text/80" />
      <View className="ml-4">
        <Text className="text-light-text/80">{label}</Text>
        <Text className="text-light-text font-bold text-lg">{value}</Text>
      </View>
    </TouchableOpacity>
  );
}
