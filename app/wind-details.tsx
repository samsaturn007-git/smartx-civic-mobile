import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Animated, Modal } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

interface SelectedHour {
  time: string;
  speed: number;
}

function InfoCard({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <BlurView intensity={50} tint="light" className="p-4 rounded-3xl items-center overflow-hidden border border-white/20">
      <MaterialCommunityIcons name={icon as any} size={32} color="white" />
      <Text className="text-white/80 text-base mt-2">{label}</Text>
      <Text className="text-white font-bold text-xl">{value}</Text>
    </BlurView>
  );
}

export default function WindDetails() {
  const router = useRouter();
  const { city } = useLocalSearchParams();
  const { width } = Dimensions.get('window');

  const [selectedHour, setSelectedHour] = useState<SelectedHour | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const windData = {
    speed: 12,
    direction: 'NW',
    gust: 25,
    beaufort: 'Moderate Breeze',
    windChill: 10,
    feelsLike: 9,
    note: 'Strong winds today. Secure loose objects and be cautious when driving.',
    hourly: [12, 14, 15, 13, 11, 10, 9, 8],
    times: ['3pm', '4pm', '5pm', '6pm', '7pm', '8pm', '9pm', '10pm'],
    daily: [
      { day: 'Mon', speed: 14, direction: 'NW', gust: 28, windChill: 8 },
      { day: 'Tue', speed: 16, direction: 'N', gust: 30, windChill: 7 },
      { day: 'Wed', speed: 15, direction: 'NNE', gust: 29, windChill: 7 },
      { day: 'Thu', speed: 13, direction: 'NE', gust: 25, windChill: 9 },
      { day: 'Fri', speed: 12, direction: 'E', gust: 22, windChill: 10 },
      { day: 'Sat', speed: 11, direction: 'ESE', gust: 20, windChill: 11 },
      { day: 'Sun', speed: 10, direction: 'SE', gust: 18, windChill: 12 },
    ]
  };

  return (
    <LinearGradient colors={['#2c3e50', '#3498db']} className="flex-1">
      <SafeAreaView>
        <ScrollView>
          <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
            <View className="p-5">
              <TouchableOpacity onPress={() => router.back()} className="absolute top-5 left-5 z-10 p-2">
                <Ionicons name="arrow-back-circle" size={40} color="#FFF" />
              </TouchableOpacity>
              <Text className="text-white text-4xl font-bold text-center mt-5">{city}</Text>
            </View>

            <BlurView intensity={80} tint="dark" className="p-5 rounded-3xl mx-5 my-5 overflow-hidden">
              <Text className="text-white/80 text-center font-semibold text-lg">{windData.note}</Text>
            </BlurView>

            <View className="p-8 items-center">
              <View className="bg-white/10 rounded-full w-72 h-72 items-center justify-center shadow-2xl">
                <MaterialCommunityIcons name="weather-windy" size={120} color="#87CEEB" />
                <Text className="text-white text-8xl font-bold mt-4">{windData.speed}<Text className="text-4xl">km/h</Text></Text>
                <Text className="text-white/80 text-3xl">{windData.direction}</Text>
              </View>
            </View>

            <View className="p-5 grid grid-cols-3 gap-5">
              <InfoCard icon="weather-windy-variant" label="Wind Gust" value={`${windData.gust} km/h`} />
              <InfoCard icon="thermometer-chevron-down" label="Wind Chill" value={`${windData.windChill}°C`} />
              <InfoCard icon="speedometer" label="Beaufort" value={windData.beaufort} />
            </View>

            <View className="p-5">
              <Text className="text-white text-3xl font-bold mb-4">Hourly</Text>
              <LineChart
                data={{
                  labels: windData.times,
                  datasets: [{ data: windData.hourly, strokeWidth: 4, color: (opacity = 1) => `rgba(135, 206, 250, ${opacity})` }],
                }}
                width={width - 40}
                height={200}
                withVerticalLines={false}
                withHorizontalLabels={false}
                chartConfig={{
                  backgroundColor: 'transparent',
                  backgroundGradientFrom: 'transparent',
                  backgroundGradientTo: 'transparent',
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                  propsForDots: { r: "6", strokeWidth: "3", stroke: "#87CEEB", fill: "#FFF" },
                }}
                bezier
                onDataPointClick={({ value, index }) => setSelectedHour({ time: windData.times[index], speed: value })}
              />
            </View>

            <View className="p-5">
              <Text className="text-white text-3xl font-bold mb-4">7-Day</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row space-x-5">
                  {windData.daily.map((day, index) => (
                    <BlurView key={index} intensity={80} tint="dark" className="items-center p-4 rounded-3xl w-40 overflow-hidden">
                      <Text className="text-white font-bold text-2xl">{day.day}</Text>
                      <MaterialCommunityIcons name="weather-windy" size={48} color="#87CEEB" className="my-3" />
                      <Text className="text-white font-bold text-2xl">{day.speed} km/h</Text>
                      <Text className="text-white/80 text-lg mt-1">Gust: {day.gust} km/h</Text>
                      <Text className="text-white/80 text-lg">Chill: {day.windChill}°C</Text>
                      <Text className="text-white/80 text-lg">{day.direction}</Text>
                    </BlurView>
                  ))}
                </View>
              </ScrollView>
            </View>
          </Animated.View>
        </ScrollView>
      <Modal
        animationType="slide"
        transparent={true}
        visible={selectedHour !== null}
        onRequestClose={() => setSelectedHour(null)}
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <BlurView intensity={80} tint="dark" className="p-8 rounded-3xl w-4/5">
            <Text className="text-white text-3xl font-bold text-center mb-4">{selectedHour?.time}</Text>
            <Text className="text-white/80 text-2xl text-center">Wind Speed: {selectedHour?.speed} km/h</Text>
            <TouchableOpacity onPress={() => setSelectedHour(null)} className="mt-6 bg-digital-blue/50 p-3 rounded-full">
              <Text className="text-white text-center font-bold text-lg">Close</Text>
            </TouchableOpacity>
          </BlurView>
        </View>
      </Modal>
    </SafeAreaView>
  </LinearGradient>
  );
}
