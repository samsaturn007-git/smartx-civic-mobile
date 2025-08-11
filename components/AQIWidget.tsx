import React from 'react';
import { View, Text, TouchableOpacity, Dimensions, Animated, Platform } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface AQIWidgetProps {
  data: {
    current: number;
    status: string;
    hourlyData: number[];
    times: string[];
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
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const chartOpacity = React.useRef(new Animated.Value(0)).current;
  const chartScale = React.useRef(new Animated.Value(0.9)).current;

  React.useEffect(() => {
    // Animate chart entry
    Animated.parallel([
      Animated.timing(chartOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(chartScale, {
        toValue: 1,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const getStatusColor = (value: number) => {
    if (value <= 50) return '#4CAF50';
    if (value <= 100) return '#FFC107';
    if (value <= 150) return '#FF9800';
    return '#F44336';
  };

  const statusColor = getStatusColor(data.current);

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
              <Text className="text-digital-blue font-semibold text-xl">Air Quality</Text>
              <Text className="text-light-text/70 text-sm">{city}</Text>
            </View>
            <MaterialCommunityIcons name="air-filter" size={32} color="#digital-blue" />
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
                data={{
                  labels: data.times,
                  datasets: [{
                    data: data.hourlyData,
                    color: (opacity = 1) => `rgba(0, 168, 255, ${opacity})`,
                    strokeWidth: 3
                  }]
                }}
                width={width}
                height={180}
                withDots={true}
                withInnerLines={false}
                withOuterLines={false}
                withVerticalLabels={true}
                withHorizontalLabels={false}
                chartConfig={{
                  backgroundColor: 'transparent',
                  backgroundGradientFrom: 'transparent',
                  backgroundGradientTo: 'transparent',
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(224, 224, 224, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(224, 224, 224, ${opacity})`,
                  propsForDots: {
                    r: "5",
                    strokeWidth: "2",
                    stroke: "#00A8FF",
                    fill: "#0D0D2B"
                  },
                  propsForBackgroundLines: {
                    strokeWidth: 0,
                  },
                  propsForLabels: {
                    fontSize: 12,
                    fill: '#E0E0E0'
                  }
                }}
                bezier
                style={{
                  paddingRight: 0,
                }}
              />
            </Animated.View>
          </View>

          {/* Status and Prediction */}
          <View className="px-6 pb-6">
            {/* Current AQI */}
            <View className="flex-row items-center justify-between">
              <View
                style={{ backgroundColor: `${statusColor}30` }}
                className="px-5 py-2 rounded-full"
              >
                <Text style={{ color: statusColor }} className="font-bold text-xl">
                  {data.current}
                </Text>
              </View>
              <View className="flex-row items-center">
                <View
                  style={{ backgroundColor: statusColor }}
                  className="w-3.5 h-3.5 rounded-full mr-2"
                />
                <Text className="text-light-text text-lg">{data.status}</Text>
              </View>
            </View>

            {/* Prediction */}
            {data.prediction && (
              <View className="mt-5 bg-dark-bg/50 rounded-lg p-4">
                <Text className="text-light-text/80 text-sm mb-2">AI Prediction</Text>
                <View className="flex-row justify-between">
                  <View>
                    <Text className="text-light-text/60 text-xs">Next Hour</Text>
                    <Text className="text-light-text font-semibold text-base">
                      {data.prediction.nextHour} AQI
                    </Text>
                  </View>
                  <View>
                    <Text className="text-light-text/60 text-xs">Next Day</Text>
                    <Text className="text-light-text font-semibold text-base">
                      {data.prediction.nextDay} AQI
                    </Text>
                  </View>
                  <View>
                    <Text className="text-light-text/60 text-xs">Confidence</Text>
                    <Text className="text-light-text font-semibold text-base">
                      {Math.round(data.prediction.confidence * 100)}%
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
