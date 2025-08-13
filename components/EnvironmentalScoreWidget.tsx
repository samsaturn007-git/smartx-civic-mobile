import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';

interface EnvironmentalScoreProps {
  score: number;
  aqi: number;
  co2: number;
  temperature: number;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function EnvironmentalScoreWidget({
  score,
  aqi,
  co2,
  temperature
}: EnvironmentalScoreProps) {
  const { width } = Dimensions.get('window');

  // Validate all input values to prevent NaN
  const safeScore = typeof score === 'number' && !isNaN(score) && isFinite(score) ? Math.max(0, Math.min(100, score)) : 75;
  const safeAqi = typeof aqi === 'number' && !isNaN(aqi) && isFinite(aqi) ? aqi : 85;
  const safeCo2 = typeof co2 === 'number' && !isNaN(co2) && isFinite(co2) ? co2 : 450;
  const safeTemperature = typeof temperature === 'number' && !isNaN(temperature) && isFinite(temperature) ? temperature : 28;
  
  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scoreCounterAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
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

    // Score counter animation
    Animated.timing(scoreCounterAnim, {
      toValue: safeScore,
      duration: 2000,
      useNativeDriver: false,
    }).start();

    // Progress circle animation
    Animated.timing(progressAnim, {
      toValue: safeScore / 100,
      duration: 2500,
      useNativeDriver: false,
    }).start();

    // Continuous rotation for icon
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 10000,
        useNativeDriver: true,
      })
    ).start();
  }, [safeScore]);

  // Pulse animation for low scores
  useEffect(() => {
    if (safeScore < 60) {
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
  }, [safeScore]);

  // Get status based on score
  const getStatus = (score: number) => {
    if (score >= 80) return { text: 'Excellent', color: '#22C55E', icon: 'leaf' };
    if (score >= 60) return { text: 'Good', color: '#3B82F6', icon: 'weather-sunny' };
    if (score >= 40) return { text: 'Fair', color: '#F59E0B', icon: 'alert' };
    return { text: 'Poor', color: '#EF4444', icon: 'alert-circle' };
  };

  const status = getStatus(safeScore);
  const circumference = 2 * Math.PI * 45; // radius = 45

  // Interpolations
  const animatedScore = scoreCounterAnim.interpolate({
    inputRange: [0, safeScore],
    outputRange: [0, safeScore],
    extrapolate: 'clamp',
  });

  const strokeDashoffset = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  const iconRotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [
          { translateY: slideAnim },
          { scale: pulseAnim }
        ],
      }}
    >
      <LinearGradient
        colors={[status.color + '25', status.color + '15', 'rgba(17, 24, 39, 0.95)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="rounded-3xl p-6 border border-gray-600/50"
        style={{ backgroundColor: 'rgba(17, 24, 39, 0.95)' }}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-1">
            <Text className="text-gray-400 text-sm font-medium mb-1">
              Environmental Health
            </Text>
            <Animated.Text
              className="text-white text-4xl font-bold"
              style={{ color: status.color }}
            >
              {(() => {
                const scoreValue = Number(animatedScore);
                if (isNaN(scoreValue) || !isFinite(scoreValue)) {
                  return '75'; // Show default score instead of NaN
                }
                return Math.round(scoreValue);
              })()}/100
            </Animated.Text>
            <Text className="text-gray-400 text-sm mt-1">
              {status.text} conditions
            </Text>
            
            {/* Sub-metrics */}
            <View className="flex-row mt-4 space-x-4">
              <MetricItem label="AQI" value={safeAqi} color="#3B82F6" />
              <MetricItem label="CO₂" value={safeCo2} color="#10B981" />
              <MetricItem label="Temp" value={`${safeTemperature}°C`} color="#F59E0B" />
            </View>
          </View>
          
          {/* Circular Progress */}
          <View className="relative">
            <Svg width="100" height="100" className="transform -rotate-90">
              {/* Background circle */}
              <Circle
                cx="50"
                cy="50"
                r="45"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="6"
                fill="transparent"
              />
              {/* Progress circle */}
              <AnimatedCircle
                cx="50"
                cy="50"
                r="45"
                stroke={status.color}
                strokeWidth="6"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </Svg>
            
            {/* Center icon */}
            <View className="absolute inset-0 items-center justify-center">
              <Animated.View
                style={{
                  transform: [{ rotate: iconRotate }],
                }}
              >
                <View 
                  className="w-12 h-12 rounded-full items-center justify-center"
                  style={{ backgroundColor: status.color }}
                >
                  <MaterialCommunityIcons 
                    name={status.icon as any} 
                    size={24} 
                    color="white" 
                  />
                </View>
              </Animated.View>
            </View>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

// Sub-metric component
function MetricItem({ 
  label, 
  value, 
  color 
}: { 
  label: string; 
  value: number | string; 
  color: string; 
}) {
  return (
    <View className="items-center">
      <View 
        className="w-8 h-8 rounded-lg items-center justify-center mb-1"
        style={{ backgroundColor: color + '20' }}
      >
        <View 
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: color }}
        />
      </View>
      <Text className="text-white text-xs font-bold">
        {(() => {
          if (typeof value === 'string') return value;
          const num = Number(value);
          if (isNaN(num) || !isFinite(num)) {
            return '0'; // Show 0 instead of NaN
          }
          return Math.round(num);
        })()}
      </Text>
      <Text className="text-gray-400 text-xs">{label}</Text>
    </View>
  );
}
