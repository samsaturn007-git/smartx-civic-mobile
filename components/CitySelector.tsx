import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface City {
  label: string;
  value: string;
}

interface CitySelectorProps {
  cities: City[];
  selectedCity: string;
  onCityChange: (city: string) => void;
  compact?: boolean;
}

export default function CitySelector({ cities, selectedCity, onCityChange, compact = false }: CitySelectorProps) {
  const [modalVisible, setModalVisible] = useState(false);

  const selectedCityLabel = cities.find(c => c.value === selectedCity)?.label;

  return (
    <View>
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        className={`flex-row items-center rounded-full ${
          compact
            ? 'bg-gray-700/50 px-3 py-1.5 ml-2'
            : 'bg-ambient-purple/50 px-4 py-2'
        }`}
      >
        <Text className={`font-semibold mr-2 ${
          compact
            ? 'text-white text-sm'
            : 'text-light-text text-lg'
        }`}>
          {selectedCityLabel}
        </Text>
        <Ionicons
          name="chevron-down"
          size={compact ? 16 : 20}
          color={compact ? "#9CA3AF" : "#E0E0E0"}
        />
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => {
          setModalVisible(!modalVisible);
        }}
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <View className="bg-dark-bg w-4/5 rounded-2xl p-5">
            <Text className="text-light-text text-2xl font-bold mb-5">Select a City</Text>
            <FlatList
              data={cities}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    onCityChange(item.value);
                    setModalVisible(false);
                  }}
                  className={`py-3 px-4 rounded-lg my-1 ${selectedCity === item.value ? 'bg-digital-blue' : 'bg-ambient-purple/50'}`}
                >
                  <Text className={`text-lg font-semibold ${selectedCity === item.value ? 'text-white' : 'text-light-text'}`}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
