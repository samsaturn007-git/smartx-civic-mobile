import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type NCRItem = { label: string; value: string };

const RAW_ITEMS: NCRItem[] = [
  { label: 'Delhi (NCT)', value: 'delhi' },
  { label: 'Gurugram (Gurgaon)', value: 'gurgaon' },
  { label: 'Noida (Gautam Budh Nagar)', value: 'noida' },
  { label: 'Ghaziabad', value: 'ghaziabad' },
  { label: 'Faridabad', value: 'faridabad' },
  { label: 'Meerut', value: 'meerut' },
  { label: 'Bulandshahr', value: 'bulandshahr' },
  { label: 'Baghpat', value: 'baghpat' },
  { label: 'Hapur', value: 'hapur' },
  { label: 'Shamli', value: 'shamli' },
  { label: 'Muzaffarnagar', value: 'muzaffarnagar' },
  { label: 'Sonipat (Sonepat)', value: 'sonipat' },
  { label: 'Panipat', value: 'panipat' },
  { label: 'Palwal', value: 'palwal' },
  { label: 'Rewari', value: 'rewari' },
  { label: 'Jhajjar', value: 'jhajjar' },
  { label: 'Rohtak', value: 'rohtak' },
  { label: 'Bhiwani', value: 'bhiwani' },
  { label: 'Charkhi Dadri', value: 'charkhi dadri' },
  { label: 'Mahendragarh', value: 'mahendragarh' },
  { label: 'Jind', value: 'jind' },
  { label: 'Karnal', value: 'karnal' },
  { label: 'Alwar', value: 'alwar' },
  { label: 'Bharatpur', value: 'bharatpur' },
];

function normalizeValue(v: string): string {
  const n = v.toLowerCase();
  if (n.includes('gurgaon') || n.includes('gurugram')) return 'gurgaon';
  if (n.includes('sonepat') || n.includes('sonipat')) return 'sonipat';
  if (n.includes('gautam budh') || n.includes('noida')) return 'noida';
  return n;
}

export default function SearchLocationNCR({ onSelect }: { onSelect: (value: string) => void }) {
  const [query, setQuery] = useState('');

  const items = useMemo(() => RAW_ITEMS.sort((a, b) => a.label.localeCompare(b.label)), []);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(i => i.label.toLowerCase().includes(q));
  }, [query, items]);

  return (
    <View className="rounded-3xl overflow-hidden border border-blue-900/30 bg-[#0b1021] mb-6">
      <LinearGradient colors={["#0c1b3a", "#0b1530"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="p-5">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center">
            <MaterialCommunityIcons name="map-search" size={20} color="#93C5FD" />
            <Text className="text-white font-semibold ml-2">Search your location</Text>
          </View>
        </View>

        <View className="bg-white/5 border border-blue-900/40 rounded-xl px-4 py-3 mb-3">
          <TextInput
            placeholder="Type to search Delhi NCR locations…"
            placeholderTextColor="#9CA3AF"
            value={query}
            onChangeText={setQuery}
            className="text-white"
          />
        </View>

        {/* Suggestions removed per revert */}
      </LinearGradient>
    </View>
  );
}
