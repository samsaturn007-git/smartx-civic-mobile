import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';

export interface ForecastStats {
  temperature: number;
  windSpeed: number;
  humidity: number;
}

export interface HourlyPoint {
  hour: string; // "14:00"
  temperature: number;
  windSpeed: number;
  rainChance: number;
}

export interface AirQualityStats {
  aqi: number;
  category: string;
  pm25: number;
  pm10: number;
}

export interface DailyPoint {
  date: string; // YYYY-MM-DD
  tempHigh: number;
  tempLow: number;
  aqi?: number;
}

export default function HomeForecastMock({
  forecast,
  hourly,
  airQuality,
  daily,
  atmosphere,
}: {
  forecast: ForecastStats;
  hourly: HourlyPoint[];
  airQuality: AirQualityStats;
  daily: DailyPoint[];
  atmosphere: {
    co2ppm: number;
    status: string;
    gases: { no2: number; o3: number; so2: number; co: number; co2: number };
  };
}) {
  const [tab, setTab] = useState<'forecast' | 'air' | 'atmosphere'>('forecast');
  const [expanded, setExpanded] = useState(false);

  const bigIcon = useMemo(() => {
    // Simple condition using forecast values only for visual icon selection
    if (forecast.temperature >= 30 && hourly[0]?.rainChance < 30) return 'weather-sunny';
    if (hourly[0]?.rainChance >= 50) return 'weather-pouring';
    if (hourly[0]?.windSpeed >= 20) return 'weather-windy';
    return 'weather-partly-cloudy';
  }, [forecast.temperature, hourly]);

  return (
    <View className="rounded-[28px] overflow-hidden border border-blue-900/40 bg-[#0b1021]">
      <LinearGradient
        colors={["#0c1b3a", "#0b1530"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        className="p-5"
      >
        {/* Segmented control */}
        <View className="bg-white/5 rounded-2xl p-1 border border-blue-900/50 flex-row mb-6">
          <SegmentButton label="Forecast" active={tab === 'forecast'} onPress={() => setTab('forecast')} />
          <SegmentButton label="Air quality" active={tab === 'air'} onPress={() => setTab('air')} />
          <SegmentButton label="Atmosphere" active={tab === 'atmosphere'} onPress={() => setTab('atmosphere')} />
        </View>

        {/* Big weather visual centered */}
        <View className="items-center mb-5">
          <View className="w-28 h-28 rounded-3xl items-center justify-center bg-yellow-300/10 border border-yellow-300/20">
            <MaterialCommunityIcons name={bigIcon as any} size={48} color="#FACC15" />
          </View>
          <View className="items-center mt-3">
            {tab === 'forecast' ? (
              <Text className="text-white text-5xl font-extrabold leading-none">{Math.round(forecast.temperature)}°</Text>
            ) : tab === 'air' ? (
              <View className="flex-row items-end">
                <Text className="text-white text-5xl font-extrabold mr-2 leading-none">{airQuality.aqi}</Text>
                <Text className="text-gray-300">AQI</Text>
              </View>
            ) : (
              <View className="flex-row items-end">
                <Text className="text-white text-5xl font-extrabold mr-2 leading-none">{Math.round(atmosphere.co2ppm)}</Text>
                <Text className="text-gray-300">CO2 ppm</Text>
              </View>
            )}
            <Text className="text-gray-300 mt-2">
              {tab === 'forecast' ? 'Current temperature' : tab === 'air' ? airQuality.category : atmosphere.status}
            </Text>
          </View>
        </View>

        {/* Three-column stats row to match screenshot */}
        <View className="flex-row justify-between mb-6">
          {tab === 'forecast' ? (
            <>
              <StatBlock icon="thermometer" title="Temp" value={`${Math.round(forecast.temperature)}°`} />
              <StatBlock icon="weather-windy" title="Wind" value={`${Math.round(forecast.windSpeed)}km/h`} />
              <StatBlock icon="water-percent" title="Humidity" value={`${Math.round(forecast.humidity)}%`} />
            </>
          ) : tab === 'air' ? (
            <>
              <StatBlock icon="leaf" title="AQI" value={`${airQuality.aqi}`} />
              <StatBlock icon="chemical-weapon" title="PM2.5" value={`${Math.round(airQuality.pm25)}µg/m³`} />
              <StatBlock icon="blur" title="PM10" value={`${Math.round(airQuality.pm10)}µg/m³`} />
            </>
          ) : (
            <>
              <StatBlock icon="molecule-co2" title="CO2" value={`${Math.round(atmosphere.co2ppm)} ppm`} />
              <StatBlock icon="chemical-weapon" title="NO2" value={`${Math.round(atmosphere.gases.no2)}µg/m³`} />
              <StatBlock icon="weather-windy" title="O3" value={`${Math.round(atmosphere.gases.o3)}µg/m³`} />
            </>
          )}
        </View>

        {/* Today strip */}
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-white font-semibold text-base">Today</Text>
          <TouchableOpacity activeOpacity={0.7} onPress={() => setExpanded(!expanded)}>
            <Text className="text-indigo-400">View full report</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
          {hourly.slice(0, 8).map((h, idx) => {
            const hour = h.hour;
            const icon = h.rainChance >= 50
              ? 'weather-rainy'
              : h.windSpeed >= 20
              ? 'weather-windy'
              : forecast.temperature >= 30 && h.rainChance < 30
              ? 'weather-sunny'
              : 'weather-partly-cloudy';
            return (
              <View key={`${hour}-${idx}`} className="mx-1 w-24 p-3 rounded-2xl bg-white/5 border border-blue-900/40 items-center">
                <Text className="text-gray-300 text-xs mb-2">{hour}</Text>
                <MaterialCommunityIcons name={icon as any} size={26} color="#93C5FD" />
                <Text className="text-white mt-2 font-semibold">{Math.round(h.temperature)}°</Text>
              </View>
            );
          })}
        </ScrollView>

        {/* AQI prediction card for next day when on Air tab */}
        {tab === 'air' && daily && daily.length > 1 && (
          <View className="mt-4 bg-white/5 border border-blue-900/40 rounded-2xl p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <MaterialCommunityIcons name="chart-line" size={20} color="#A78BFA" />
                <Text className="text-white font-semibold ml-2">AQI prediction</Text>
              </View>
              <Text className="text-gray-300 text-xs">
                {new Date(daily[1].date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              </Text>
            </View>
            <View className="flex-row items-center justify-between mt-3">
              <Text className="text-white text-2xl font-bold">{typeof daily[1].aqi === 'number' ? Math.round(daily[1].aqi as number) : '—'}</Text>
              <MaterialCommunityIcons name="air-filter" size={24} color="#93C5FD" />
            </View>
          </View>
        )}

        {/* Atmosphere details when on Atmosphere tab */}
        {tab === 'atmosphere' && (
          <View className="mt-4">
            <View className="flex-row flex-wrap -mx-1">
              {[
                { label: 'NO2', value: atmosphere.gases.no2 },
                { label: 'O3', value: atmosphere.gases.o3 },
                { label: 'SO2', value: atmosphere.gases.so2 },
                { label: 'CO', value: atmosphere.gases.co },
              ].map((g, idx) => (
                <View key={idx} className="mx-1 flex-1 min-w-[46%] bg-white/5 border border-blue-900/40 rounded-2xl p-4 mb-3">
                  <Text className="text-gray-300 text-xs">{g.label}</Text>
                  <Text className="text-white text-lg font-semibold mt-1">{Math.round(g.value)} µg/m³</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Expandable full report section */}
        {expanded && (
          <View className="mt-5">
            {tab === 'forecast' ? (
              <View>
                <Text className="text-white font-semibold mb-3">Next forecast</Text>
                {daily.slice(0, 5).map((d, idx) => (
                  <View key={idx} className="flex-row items-center justify-between bg-white/5 border border-blue-900/30 rounded-2xl p-4 mb-3">
                    <View>
                      <Text className="text-white font-semibold">
                        {new Date(d.date).toLocaleDateString('en-US', { weekday: 'long' })}
                      </Text>
                      <Text className="text-gray-400 text-xs">
                        {new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </Text>
                    </View>
                    <View className="flex-row items-center">
                      <Text className="text-white text-2xl font-bold mr-2">{Math.round(d.tempHigh)}°</Text>
                      <MaterialCommunityIcons name="weather-partly-rainy" size={24} color="#93C5FD" />
                    </View>
                  </View>
                ))}
              </View>
            ) : tab === 'air' ? (
              <View>
                <Text className="text-white font-semibold mb-3">Air quality breakdown</Text>
                {[
                  { label: 'PM2.5', value: airQuality.pm25, icon: 'chemical-weapon' },
                  { label: 'PM10', value: airQuality.pm10, icon: 'blur' },
                ].map((p, idx) => (
                  <View key={idx} className="flex-row items-center justify-between bg-white/5 border border-blue-900/30 rounded-2xl p-4 mb-3">
                    <View className="flex-row items-center">
                      <MaterialCommunityIcons name={p.icon as any} size={20} color="#A78BFA" />
                      <Text className="text-white font-semibold ml-3">{p.label}</Text>
                    </View>
                    <Text className="text-white text-base">{Math.round(p.value)} µg/m³</Text>
                  </View>
                ))}
              </View>
            ) : (
              <View>
                <Text className="text-white font-semibold mb-3">Atmosphere breakdown</Text>
                {[
                  { label: 'CO2', value: atmosphere.co2ppm, unit: 'ppm' },
                  { label: 'NO2', value: atmosphere.gases.no2, unit: 'µg/m³' },
                  { label: 'O3', value: atmosphere.gases.o3, unit: 'µg/m³' },
                  { label: 'SO2', value: atmosphere.gases.so2, unit: 'µg/m³' },
                  { label: 'CO', value: atmosphere.gases.co, unit: 'µg/m³' },
                ].map((g, idx) => (
                  <View key={idx} className="flex-row items-center justify-between bg-white/5 border border-blue-900/30 rounded-2xl p-4 mb-3">
                    <View className="flex-row items-center">
                      <MaterialCommunityIcons name="atom" size={20} color="#A78BFA" />
                      <Text className="text-white font-semibold ml-3">{g.label}</Text>
                    </View>
                    <Text className="text-white text-base">{Math.round(g.value)} {g.unit}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </LinearGradient>
    </View>
  );
}

function SegmentButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} className={`flex-1 py-2 rounded-xl items-center ${active ? 'bg-indigo-500' : ''}`}>
      <Text className={`font-semibold ${active ? 'text-white' : 'text-gray-300'}`}>{label}</Text>
    </TouchableOpacity>
  );
}

function MiniStat({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View className="flex-row items-center mb-2">
      <MaterialCommunityIcons name={icon} size={16} color="#A78BFA" />
      <Text className="text-gray-300 text-xs ml-2" style={{ minWidth: 60 }}>{label}</Text>
      <Text className="text-white text-xs ml-2">{value}</Text>
    </View>
  );
}

function StatBlock({ icon, title, value }: { icon: any; title: string; value: string }) {
  return (
    <View className="flex-1 items-center">
      <MaterialCommunityIcons name={icon} size={18} color="#93C5FD" />
      <Text className="text-gray-400 text-xs mt-1">{title}</Text>
      <Text className="text-white font-semibold mt-1">{value}</Text>
    </View>
  );
}
