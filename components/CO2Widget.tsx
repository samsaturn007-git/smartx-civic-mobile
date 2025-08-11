import React from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface CO2Data {
  current: number;
  status: string;
  hourlyData: number[];
  times: string[];
}

interface CO2WidgetProps {
  data: CO2Data;
  city: string;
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

export default function CO2Widget({ data, city }: CO2WidgetProps) {
  const statusColor = getStatusColor(data.current);
  const statusText = getStatusText(data.current);
  const tips = getTips(data.current);
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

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
              <MaterialCommunityIcons name="molecule-co2" size={32} color={statusColor} />
              <Text className="text-light-text ml-4 text-xl font-semibold">CO₂ Levels</Text>
            </View>
            <Text className="text-light-text/70 text-sm ml-12">{city}</Text>
          </View>
          <View className="bg-dark-bg/50 px-5 py-2 rounded-full">
            <Text style={{ color: statusColor }} className="font-bold text-lg">
              {data.current} ppm
            </Text>
          </View>
        </View>

        <View className="bg-dark-bg/50 p-5 rounded-lg mb-5">
          <Text className="text-light-text/80 text-sm mb-2">Current Status</Text>
          <View className="flex-row justify-between items-center">
            <Text className="text-light-text text-xl font-semibold">{statusText}</Text>
            <View style={{ backgroundColor: statusColor + '30' }} className="px-4 py-1.5 rounded-full">
              <Text style={{ color: statusColor }} className="font-medium text-sm">
                {data.current > 1000 ? 'Ventilation needed' : 'Normal range'}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row justify-between items-end mt-2 mb-5">
          {recentData.map((value, index) => (
            <View key={index} className="items-center">
              <Text className="text-light-text/60 text-xs mb-1">{recentTimes[index]}</Text>
              <View
                style={{
                  height: 90,
                  backgroundColor: getStatusColor(value) + '20',
                  width: 24,
                }}
                className="rounded-lg justify-end mb-1 overflow-hidden"
              >
                <View
                  style={{
                    height: `${(value / 2000) * 100}%`,
                    backgroundColor: getStatusColor(value)
                  }}
                  className="rounded-lg"
                />
              </View>
              <Text className="text-light-text/80 text-xs">{value}</Text>
            </View>
          ))}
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
