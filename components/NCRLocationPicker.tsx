import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export type NCRItem = { label: string; value: string };

const RAW_ITEMS: NCRItem[] = [
  // Delhi
  { label: 'Delhi (NCT)', value: 'delhi' },
  // Haryana
  { label: 'Bhiwani', value: 'bhiwani' },
  { label: 'Charkhi Dadri', value: 'charkhi dadri' },
  { label: 'Faridabad', value: 'faridabad' },
  { label: 'Gurugram', value: 'gurugram' },
  { label: 'Jhajjar', value: 'jhajjar' },
  { label: 'Jind', value: 'jind' },
  { label: 'Karnal', value: 'karnal' },
  { label: 'Mahendragarh', value: 'mahendragarh' },
  { label: 'Nuh', value: 'nuh' },
  { label: 'Palwal', value: 'palwal' },
  { label: 'Panipat', value: 'panipat' },
  { label: 'Rewari', value: 'rewari' },
  { label: 'Rohtak', value: 'rohtak' },
  { label: 'Sonepat', value: 'sonepat' },
  // Uttar Pradesh
  { label: 'Baghpat', value: 'baghpat' },
  { label: 'Bulandshahr', value: 'bulandshahr' },
  { label: 'Gautam Budh Nagar (Noida)', value: 'noida' },
  { label: 'Ghaziabad', value: 'ghaziabad' },
  { label: 'Hapur', value: 'hapur' },
  { label: 'Meerut', value: 'meerut' },
  { label: 'Muzaffarnagar', value: 'muzaffarnagar' },
  { label: 'Shamli', value: 'shamli' },
  // Rajasthan
  { label: 'Alwar', value: 'alwar' },
  { label: 'Bharatpur', value: 'bharatpur' },
];

function normalizeToProviderValue(v: string): string {
  // Map common aliases to provider-friendly values.
  // Keep existing city keys if already supported elsewhere.
  const n = v.toLowerCase();
  if (n === 'gurugram') return 'gurgaon';
  if (n === 'noida') return 'noida'; // Gautam Budh Nagar
  if (n === 'sonepat') return 'sonipat';
  return n;
}

export default function NCRLocationPicker({
  onSelect,
  selectedLabel,
}: {
  onSelect: (value: string, label: string) => void;
  selectedLabel?: string;
}) {
  const [query, setQuery] = useState('');

  const sortedItems = useMemo(() => {
    return [...RAW_ITEMS].sort((a, b) => a.label.localeCompare(b.label));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedItems;
    return sortedItems.filter(i => i.label.toLowerCase().includes(q));
  }, [query, sortedItems]);

  const topFour = filtered.slice(0, 4);
  const rest = filtered.slice(4);

  return (
    <View className="rounded-3xl overflow-hidden border border-blue-900/30 bg-[#0b1021] mb-6">
      <LinearGradient
        colors={["#0c1b3a", "#0b1530"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="p-5"
      >
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center">
            <MaterialCommunityIcons name="map-search" size={20} color="#93C5FD" />
            <Text className="text-white font-semibold ml-2">Pick a location</Text>
          </View>
          {selectedLabel ? (
            <Text className="text-gray-300 text-xs">{selectedLabel}</Text>
          ) : null}
        </View>

        <View className="bg-white/5 border border-blue-900/40 rounded-xl px-4 py-3 mb-3">
          <TextInput
            placeholder="Type to search NCR districts…"
            placeholderTextColor="#9CA3AF"
            value={query}
            onChangeText={setQuery}
            className="text-white"
          />
        </View>

        {/* Top 4 quick picks */}
        <View className="space-y-2 mb-3">
          {topFour.map((i) => (
            <TouchableOpacity
              key={i.value}
              className="flex-row items-center justify-between bg-white/5 border border-blue-900/40 rounded-xl px-4 py-3"
              activeOpacity={0.8}
              onPress={() => onSelect(normalizeToProviderValue(i.value), i.label)}
            >
              <Text className="text-white">{i.label}</Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color="#93C5FD" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Remaining scrollable */}
        {rest.length > 0 && (
          <View className="max-h-48">
            <FlatList
              data={rest}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  className="flex-row items-center justify-between bg-white/5 border border-blue-900/40 rounded-xl px-4 py-3 mb-2"
                  activeOpacity={0.8}
                  onPress={() => onSelect(normalizeToProviderValue(item.value), item.label)}
                >
                  <Text className="text-white">{item.label}</Text>
                  <MaterialCommunityIcons name="chevron-right" size={18} color="#93C5FD" />
                </TouchableOpacity>
              )}
            />
          </View>
        )}
      </LinearGradient>
    </View>
  );
}
