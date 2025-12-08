import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface CO2Data {
  current: number;
  status: string;
  hourlyData: number[];
  times: string[];
}

interface CO2WidgetProps {
  data: CO2Data;
  city: string;
  pollutants?: {
    no2?: number;
    o3?: number;
    so2?: number;
    co?: number;
    co2?: number;
  };
}

const getStatusColor = (value: number) => {
  if (value < 800) return '#22C55E'; // Good - Green
  if (value < 1000) return '#EAB308'; // Moderate - Yellow
  if (value < 1500) return '#F97316'; // Poor - Orange
  return '#EF4444'; // Dangerous - Red
};

const getStatusText = (value: number) => {
  if (value < 800) return 'Good';
  if (value < 1000) return 'Moderate';
  if (value < 1500) return 'Poor';
  return 'Dangerous';
};

const getTips = (value: number) => {
  const tips = [];
  if (value >= 1000) {
    tips.push('Open windows for 5-10 minutes');
    tips.push('Use air purifiers if available');
    tips.push('Check ventilation systems');
    tips.push('Consider using indoor plants');
  } else {
    tips.push('Maintain current ventilation');
    tips.push('Monitor levels regularly');
    tips.push('Keep air filters clean');
    tips.push('Consider adding indoor plants');
  }
  return tips;
};

export default function CO2Widget({ data, city, pollutants }: CO2WidgetProps) {
  // Validate CO2 data to prevent NaN values
  const safeCO2Value = typeof data.current === 'number' && !isNaN(data.current) && isFinite(data.current) ? data.current : 450;

  // Safe pollutant values (fallbacks keep UI stable if not provided)
  const safeNO2 = typeof pollutants?.no2 === 'number' && isFinite(pollutants.no2!) ? pollutants!.no2! : 40;
  const safeO3 = typeof pollutants?.o3 === 'number' && isFinite(pollutants.o3!) ? pollutants!.o3! : 80;
  const safeSO2 = typeof pollutants?.so2 === 'number' && isFinite(pollutants.so2!) ? pollutants!.so2! : 20;
  const safeCO = typeof pollutants?.co === 'number' && isFinite(pollutants.co!) ? pollutants!.co! : 5;
  const safeCO2 = typeof pollutants?.co2 === 'number' && isFinite(pollutants.co2!) ? pollutants!.co2! : safeCO2Value;

  const statusColor = getStatusColor(safeCO2Value);
  const statusText = getStatusText(safeCO2Value);
  const tips = getTips(safeCO2Value);
  const [showTips, setShowTips] = useState(false);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const co2CounterAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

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

    // CO2 counter animation
    Animated.timing(co2CounterAnim, {
      toValue: safeCO2Value,
      duration: 2000,
      useNativeDriver: false,
    }).start();

    // Progress animation
    Animated.timing(progressAnim, {
      toValue: Math.min(safeCO2Value / 2000, 1), // Max 2000 ppm
      duration: 2500,
      useNativeDriver: false,
    }).start();
  }, [safeCO2Value]);

  // Pulse animation for high CO2
  useEffect(() => {
    if (safeCO2Value > 1000) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [safeCO2Value]);

  // Tips toggle animation
  useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: showTips ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [showTips]);

  // Get last 4 hours of data based on current time
  const currentHour = new Date().getHours();
  const recentData = data.hourlyData.slice(-4);
  const recentTimes = Array.from({ length: 4 }, (_, i) => {
    const hour = (currentHour - (3 - i) + 24) % 24;
    return `${hour}:00`;
  });

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        activeOpacity={1}
        className="flex-1 bg-ambient-purple/30 p-6 rounded-3xl backdrop-blur-lg border border-digital-blue/20"
      >
        <View className="flex-row justify-between items-center mb-5">
          <View>
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="earth" size={32} color={statusColor} />
              <Text className="text-light-text ml-4 text-xl font-semibold">Atmosphere</Text>
            </View>
            <Text className="text-light-text/70 text-sm ml-12">{city}</Text>
          </View>
          <View className="bg-dark-bg/50 px-5 py-2 rounded-full">
            <Text style={{ color: statusColor }} className="font-bold text-lg">
              {safeCO2Value} ppm
            </Text>
          </View>
        </View>

        <View className="bg-dark-bg/50 p-5 rounded-lg mb-5">
          <Text className="text-light-text/80 text-sm mb-2">Current Status</Text>
          <View className="flex-row justify-between items-center">
            <Text className="text-light-text text-xl font-semibold">{statusText}</Text>
            <View style={{ backgroundColor: statusColor + '30' }} className="px-4 py-1.5 rounded-full">
              <Text style={{ color: statusColor }} className="font-medium text-sm">
                {safeCO2Value > 1000 ? 'Ventilation needed' : 'Normal range'}
              </Text>
            </View>
          </View>
        </View>

        {/* Gas mini-cards replacing bars: 3 on first row, 2 on second row */}
        <View className="mt-1 mb-5">
          <View className="flex-row justify-between mb-3">
            <GasCard label="NO₂" value={safeNO2} color="#60A5FA" />
            <GasCard label="O₃" value={safeO3} color="#34D399" />
            <GasCard label="SO₂" value={safeSO2} color="#F59E0B" />
          </View>
          <View className="flex-row justify-between">
            <GasCard label="CO" value={safeCO} color="#A78BFA" />
            <GasCard label="CO₂" value={safeCO2} color="#F472B6" />
            <View style={{ width: '31%' }} />
          </View>
        </View>

        <View className="bg-dark-bg/50 p-5 rounded-lg">
          <Text className="text-light-text/80 text-sm mb-2">Recommendations</Text>
          <View className="space-y-3">
            {tips.map((tip, index) => (
              <View key={index} className="flex-row items-center">
                <MaterialCommunityIcons
                  name="lightbulb-on-outline"
                  size={24}
                  color="#highlight"
                />
                <Text className="text-light-text/70 text-sm ml-3 flex-1">
                  {tip}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

function GasCard({ label, value, color }: { label: string; value: number; color: string }) {
  const display = Number.isFinite(value) ? Math.round(value) : 0;
  return (
    <View
      className="items-center p-4 rounded-2xl border"
      style={{ width: '31%', backgroundColor: color + '20', borderColor: color + '40' as any }}
    >
      <Text className="font-semibold" style={{ color }}>{label}</Text>
      <Text className="text-white text-base mt-1">{display} ppm</Text>
    </View>
  );
}
