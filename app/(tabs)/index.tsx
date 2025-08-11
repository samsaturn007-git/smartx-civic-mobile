import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useAuth } from '../../providers/AuthProvider';
import AQIWidget from '../../components/AQIWidget';
import WeatherWidget from '../../components/WeatherWidget';
import CO2Widget from '../../components/CO2Widget';
import { fetchEnvironmentalData, type EnvironmentalData } from '../../utils/environmentalData';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import CitySelector from '../../components/CitySelector';

interface User {
  id: string;
  username: string;
  email: string;
}

export default function Dashboard() {
  const router = useRouter();
  const { user } = useAuth() as { user: User | null };
  const [refreshing, setRefreshing] = React.useState(false);
  const [selectedCity, setSelectedCity] = React.useState('thane');
  const [environmentalData, setEnvironmentalData] = React.useState<EnvironmentalData | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!user) {
      router.replace('/(auth)');
    }
  }, [user]);

  const currentDate = new Date();
  const formattedDate = currentDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });

  const cities = [
    { label: 'Thane', value: 'thane' },
    { label: 'Borivali', value: 'borivali' },
    { label: 'Pune', value: 'pune' },
    { label: 'Nashik', value: 'nashik' },
    { label: 'Kharghar', value: 'kharghar' },
    { label: 'Panvel', value: 'panvel' }
  ];

  const fetchData = React.useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchEnvironmentalData(selectedCity);
      setEnvironmentalData(data);
    } catch (error) {
      console.error('Error fetching environmental data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedCity]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const handleCityChange = (city: string) => {
    setSelectedCity(city);
  };

  if (!environmentalData) {
    return (
      <View className="flex-1 bg-gray-900/95 items-center justify-center">
        <Text className="text-white text-lg">Loading...</Text>
      </View>
    );
  }

  const weatherData = {
    temp: Math.round(environmentalData.current.temperature),
    high: Math.round(environmentalData.current.temperature + 2),
    low: Math.round(environmentalData.current.temperature - 2),
    humidity: Math.round(environmentalData.current.humidity),
    condition: environmentalData.current.temperature > 30 ? 'sunny' : 'cloudy',
    chanceOfRain: Math.round(environmentalData.current.humidity / 2)
  };

  const co2Data = {
    current: environmentalData.current.co2,
    status: environmentalData.current.co2 < 800 ? 'Good' : 'Moderate',
    hourlyData: environmentalData.hourly.map(h => h.co2),
    times: environmentalData.hourly.map(h => h.hour)
  };

  const airQualityData = {
    current: environmentalData.current.aqi.value,
    status: environmentalData.current.aqi.category,
    hourlyData: environmentalData.hourly.map(h => h.aqi.value),
    times: environmentalData.hourly.map(h => h.hour)
  };

  return (
    <View className="flex-1 bg-dark-bg">
      <LinearGradient
        colors={['rgba(60, 27, 109, 0.5)', 'rgba(13, 13, 43, 0)']}
        style={{ position: 'absolute', width: '100%', height: 400 }}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />
      <ScrollView
        className="flex-1 px-5"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#E0E0E0" />
        }
      >
        {/* Header Section */}
        <View className="pt-16 pb-8 px-5">
          <View className="flex-row justify-between items-center mb-4 shadow-subtle-shadow">
            <View>
              <Text className="text-digital-blue text-sm font-semibold tracking-wider">
                {formattedDate}
              </Text>
              <Text className="text-light-text text-3xl font-bold tracking-tight">
                Hey {user?.username || 'User'}!
              </Text>
            </View>
            <CitySelector
              cities={cities}
              selectedCity={selectedCity}
              onCityChange={handleCityChange}
            />
          </View>
          <Text className="text-light-text/80 text-lg font-medium">
            Your smart city dashboard is ready.
          </Text>
        </View>

        {/* Main Content */}
        <View className="space-y-5">
          {/* Weather Widget */}
          <View className="shadow-xl shadow-blue-500/30">
            <WeatherWidget data={weatherData} city={selectedCity} />
          </View>

          {/* AQI Widget */}
          <View className="shadow-xl shadow-blue-500/30">
            <AQIWidget data={airQualityData} city={selectedCity} />
          </View>
          
          {/* CO2 Widget */}
          <View className="shadow-xl shadow-blue-500/30">
            <CO2Widget data={co2Data} city={selectedCity} />
          </View>

          {/* Tips Section */}
          <View className="bg-ambient-purple/30 p-5 rounded-2xl backdrop-blur-lg border border-digital-blue/20">
            <View className="flex-row justify-between items-center mb-4">
              <View className="flex-row items-center">
                <MaterialCommunityIcons name="lightbulb-on" size={28} color="#highlight" />
                <Text className="text-light-text font-semibold text-xl ml-3">Smart Insights</Text>
              </View>
            </View>
            <View className="space-y-4">
              {environmentalData.current.co2 > 1000 ? (
                <Tip
                  icon="window-maximize"
                  title="Ventilation Alert"
                  description="CO₂ levels are high. Open windows for fresh air."
                  color="#EF4444"
                />
              ) : null}
              {environmentalData.current.humidity > 60 ? (
                <Tip
                  icon="water-percent"
                  title="Humidity Check"
                  description="High humidity detected. Consider dehumidification."
                  color="#00A8FF"
                />
              ) : null}
              <Tip
                icon="leaf"
                title="Eco-Friendly Living"
                description="Maintain optimal conditions for energy efficiency."
                color="#22C55E"
              />
            </View>
          </View>
        </View>

        {/* Bottom Spacing */}
        <View className="h-20" />
      </ScrollView>
    </View>
  );
}

function Tip({ icon, title, description, color }: {
  icon: string;
  title: string;
  description: string;
  color: string;
}) {
  return (
    <View className="flex-row items-center bg-dark-bg/50 p-5 rounded-2xl border border-digital-blue/10">
      <View style={{ backgroundColor: color + '20' }} className="p-4 rounded-2xl mr-5">
        <MaterialCommunityIcons name={icon as any} size={32} color={color} />
      </View>
      <View className="flex-1">
        <Text className="text-light-text font-semibold text-lg">{title}</Text>
        <Text className="text-light-text/70 text-sm mt-1">{description}</Text>
      </View>
    </View>
  );
}

function NavButton({ iconName, label, active = false }: {
  iconName: string;
  label: string;
  active?: boolean;
}) {
  return (
    <TouchableOpacity className="items-center">
      <Feather 
        name={iconName as any} 
        size={24} 
        color={active ? "#3B82F6" : "#9CA3AF"} 
      />
      <Text className={`text-xs mt-1 ${active ? "text-blue-500" : "text-gray-400"}`}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}
