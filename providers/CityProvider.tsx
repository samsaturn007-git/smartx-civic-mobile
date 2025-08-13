import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface City {
  label: string;
  value: string;
}

export const CITIES: City[] = [
  { label: 'Thane', value: 'thane' },
  { label: 'Borivali', value: 'borivali' },
  { label: 'Pune', value: 'pune' },
  { label: 'Nashik', value: 'nashik' },
  { label: 'Kharghar', value: 'kharghar' },
  { label: 'Panvel', value: 'panvel' }
];

interface CityContextType {
  selectedCity: string;
  selectedCityLabel: string;
  cities: City[];
  setSelectedCity: (city: string) => void;
}

const CityContext = createContext<CityContextType>({
  selectedCity: 'thane',
  selectedCityLabel: 'Thane',
  cities: CITIES,
  setSelectedCity: () => {},
});

const STORAGE_KEY = 'selected_city';

export function CityProvider({ children }: { children: React.ReactNode }) {
  const [selectedCity, setSelectedCityState] = useState<string>('thane');

  // Load persisted city selection on app start
  useEffect(() => {
    const loadPersistedCity = async () => {
      try {
        const persistedCity = await AsyncStorage.getItem(STORAGE_KEY);
        if (persistedCity && CITIES.some(city => city.value === persistedCity)) {
          setSelectedCityState(persistedCity);
        }
      } catch (error) {
        console.error('Error loading persisted city:', error);
      }
    };

    loadPersistedCity();
  }, []);

  // Persist city selection when it changes
  const setSelectedCity = async (city: string) => {
    try {
      setSelectedCityState(city);
      await AsyncStorage.setItem(STORAGE_KEY, city);
    } catch (error) {
      console.error('Error persisting city selection:', error);
    }
  };

  const selectedCityLabel = CITIES.find(city => city.value === selectedCity)?.label || 'Thane';

  return (
    <CityContext.Provider
      value={{
        selectedCity,
        selectedCityLabel,
        cities: CITIES,
        setSelectedCity,
      }}
    >
      {children}
    </CityContext.Provider>
  );
}

export const useCity = () => {
  const context = useContext(CityContext);
  if (context === undefined) {
    throw new Error('useCity must be used within a CityProvider');
  }
  return context;
};
