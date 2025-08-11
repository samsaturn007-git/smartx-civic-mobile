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
}

export default function CitySelector({ cities, selectedCity, onCityChange }: CitySelectorProps) {
  const [modalVisible, setModalVisible] = useState(false);

  const selectedCityLabel = cities.find(c => c.value === selectedCity)?.label;

  return (
    <View>
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        className="flex-row items-center bg-ambient-purple/50 rounded-full px-4 py-2"
      >
        <Text className="text-light-text font-semibold text-lg mr-2">{selectedCityLabel}</Text>
        <Ionicons name="chevron-down" size={20} color="#E0E0E0" />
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
