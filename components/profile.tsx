import React, { useState, useEffect } from 'react';
import { Text, TouchableOpacity, View, SafeAreaView, Modal, ScrollView, Platform, TextInput, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { User, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/utils/supabase';
import { Picker } from '@react-native-picker/picker';
import ReusableHeader from './ReusableHeader';

interface ProfileSettings {
  gender: 'Female' | 'Male' | null;
  age: number;
  hasDependent: boolean | null;
  allergies: string[];
  smokingStatus: 'frequent' | 'rare' | 'never' | null;
  otherDifficulties?: string | null;
}

interface ProfileProps {
  user: User;
  signOut: () => Promise<{ error: AuthError | null }>;
}

const ALLERGY_OPTIONS = [
  'Air Pollution',
  'Smoke',
  'Dust',
  'Pollen',
  'Mold',
  'Pet Dander',
  'Chemical Fumes'
];

const AGE_OPTIONS = Array.from({ length: 100 }, (_, i) => i + 1);

export default function Profile({ user, signOut }: ProfileProps) {
  const [settings, setSettings] = useState<ProfileSettings>({
    gender: null,
    age: 29,
    hasDependent: null,
    allergies: [],
    smokingStatus: null,
    otherDifficulties: null,
  });
  const [showAllergiesModal, setShowAllergiesModal] = useState(false);
  const [showAgeModal, setShowAgeModal] = useState(false);
  const [showSmokingModal, setShowSmokingModal] = useState(false);
  const [showRespiratoryModal, setShowRespiratoryModal] = useState(false);
  const [respiratoryProblem, setRespiratoryProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadProfileSettings();
  }, []);

  const loadProfileSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('UserSettings')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      if (data) {
        setSettings({
          gender: (data as any).gender ?? null,
          age: (data as any).age ?? 29,
          hasDependent: (data as any).hasDependent ?? null,
          allergies: (data as any).allergies ?? [],
          smokingStatus: (data as any).smokingStatus ?? null,
          otherDifficulties: (data as any).otherDifficulties ?? null,
        });
      }
    } catch (error) {
      console.error('Error loading profile settings:', error);
    }
  };

  const saveProfileSettings = async () => {
    setIsSaving(true);
    try {
      const payload = {
        user_id: user.id,
        gender: settings.gender,
        age: settings.age,
        hasDependent: settings.hasDependent,
        allergies: settings.allergies,
        smokingStatus: settings.smokingStatus,
        otherDifficulties: settings.otherDifficulties ?? null,
        updated_at: new Date().toISOString(),
      };

      const upsertPromise = supabase
        .from('UserSettings')
        .upsert(payload, { onConflict: 'user_id' });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Save timed out. Please check network or permissions.')), 12000)
      );

      const result: any = await Promise.race([upsertPromise, timeoutPromise]);
      const error = result?.error;
      if (error) throw error;
      alert('Settings saved successfully!');
    } catch (error: any) {
      console.error('Error saving profile settings:', error);
      alert(`Failed to save settings: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleAllergy = (allergy: string) => {
    setSettings(prev => ({
      ...prev,
      allergies: prev.allergies.includes(allergy)
        ? prev.allergies.filter(a => a !== allergy)
        : [...prev.allergies, allergy]
    }));
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-900">
      {/* Top bar in original position */}
      <ReusableHeader title="Profile" />
      <LinearGradient
        colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.6)']}
        className="flex-1"
      >
        <ScrollView
          className="px-6"
          contentContainerStyle={{ paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Diagnosis heading and subtitle */}
          <Text className="text-white text-2xl font-bold mb-1">
            Profile Diagnosis
          </Text>
          <Text className="text-gray-300 mb-6">
            Fill in your details for relevant information.
          </Text>

        {/* Gender Selection */}
        <View className="mb-6">
          <Text className="text-white mb-3">What is your gender?</Text>
          <View className="flex-row space-x-4">
            <TouchableOpacity
              onPress={() => setSettings(prev => ({ ...prev, gender: 'Female' }))}
              className={`px-6 py-2 rounded-full ${
                settings.gender === 'Female' ? 'bg-blue-500' : 'bg-gray-700'
              }`}
            >
              <Text className="text-white">Female</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSettings(prev => ({ ...prev, gender: 'Male' }))}
              className={`px-6 py-2 rounded-full ${
                settings.gender === 'Male' ? 'bg-blue-500' : 'bg-gray-700'
              }`}
            >
              <Text className="text-white">Male</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Age Selection */}
        <View className="mb-6">
          <Text className="text-white mb-3">How old are you?</Text>
          <TouchableOpacity 
            onPress={() => setShowAgeModal(true)}
            className="bg-gray-700 px-4 py-3 rounded-lg flex-row justify-between items-center"
          >
            <Text className="text-white">{settings.age}</Text>
            <MaterialIcons name="keyboard-arrow-down" size={24} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Dependent Question */}
        <View className="mb-6">
          <Text className="text-white mb-3">Do you have a child or an elder with you?</Text>
          <View className="flex-row space-x-4">
            <Pressable
              accessibilityRole="button"
              onPress={() => setSettings(prev => ({ ...prev, hasDependent: true }))}
              style={({ pressed }) => ({
                opacity: pressed ? 0.85 : 1,
              })}
              className={`px-6 py-2 rounded-full ${
                settings.hasDependent === true ? 'bg-blue-500' : 'bg-gray-700'
              }`}
            >
              <Text className="text-white">Yes</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setSettings(prev => ({ ...prev, hasDependent: false }))}
              style={({ pressed }) => ({
                opacity: pressed ? 0.85 : 1,
              })}
              className={`px-6 py-2 rounded-full ${
                settings.hasDependent === false ? 'bg-blue-500' : 'bg-gray-700'
              }`}
            >
              <Text className="text-white">No</Text>
            </Pressable>
          </View>
        </View>

        {/* Allergies Selection */}
        <View className="mb-6">
          <Text className="text-white mb-3">Do you have any allergies?</Text>
          <TouchableOpacity 
            onPress={() => setShowAllergiesModal(true)}
            className="bg-gray-700 px-4 py-3 rounded-lg flex-row justify-between items-center"
          >
            <Text className="text-white">
              {settings.allergies.length > 0
                ? settings.allergies.join(', ')
                : 'Select allergies'}
            </Text>
            <MaterialIcons name="keyboard-arrow-down" size={24} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Smoking Status Dropdown */}
        <View className="mb-6">
          <Text className="text-white mb-3">Smoking status</Text>
          <TouchableOpacity 
            onPress={() => setShowSmokingModal(true)}
            className="bg-gray-700 px-4 py-3 rounded-lg flex-row justify-between items-center"
          >
            <Text className="text-white">
              {settings.smokingStatus ? settings.smokingStatus : 'Select status'}
            </Text>
            <MaterialIcons name="keyboard-arrow-down" size={24} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Respiratory Problems Dropdown */}
        <View className="mb-6">
          <Text className="text-white mb-3">Respiratory problems</Text>
          <TouchableOpacity
            onPress={() => setShowRespiratoryModal(true)}
            className="bg-gray-700 px-4 py-3 rounded-lg flex-row justify-between items-center"
          >
            <Text className="text-white">
              {respiratoryProblem ?? 'Select condition'}
            </Text>
            <MaterialIcons name="keyboard-arrow-down" size={24} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Other Difficulties - Large Description Field */}
        <View className="mb-6">
          <Text className="text-white mb-3">Describe other difficulties</Text>
          <View className="bg-gray-700 rounded-xl border border-gray-600">
            <TextInput
              multiline
              numberOfLines={6}
              style={{
                color: 'white',
                paddingHorizontal: 12,
                paddingVertical: 12,
                minHeight: 160,
                textAlignVertical: 'top',
              }}
              placeholder="Add any other health or environmental difficulties you face..."
              placeholderTextColor="#9CA3AF"
              value={settings.otherDifficulties ?? ''}
              onChangeText={(txt) => setSettings((prev) => ({ ...prev, otherDifficulties: txt }))}
            />
          </View>
        </View>

          {/* Save Button */}
          <TouchableOpacity 
            onPress={saveProfileSettings}
            disabled={isSaving}
            className={`bg-blue-500 py-3 rounded-lg mb-4 ${isSaving ? 'opacity-50' : ''}`}
          >
            <Text className="text-white text-center font-semibold">
              {isSaving ? 'Saving...' : 'Save Settings'}
            </Text>
          </TouchableOpacity>

        {/* Progress Dots removed as requested */}

          {/* Sign Out Button placed at end */}
          <TouchableOpacity
            onPress={async () => {
              const { error } = await signOut();
              if (error) {
                console.error('Error signing out:', error);
              }
            }}
            className="bg-red-500 py-3 rounded-lg mb-6"
          >
            <Text className="text-white text-center font-semibold">Sign Out</Text>
          </TouchableOpacity>

        {/* Age Picker Modal */}
        <Modal
          visible={showAgeModal}
          transparent={true}
          animationType="slide"
        >
          <View className="flex-1 bg-black/50 justify-end">
            <View className="bg-gray-800 rounded-t-3xl">
              <View className="flex-row justify-between items-center p-4 border-b border-gray-700">
                <Text className="text-white text-xl font-bold">Select Age</Text>
                <TouchableOpacity onPress={() => setShowAgeModal(false)}>
                  <MaterialIcons name="close" size={24} color="white" />
                </TouchableOpacity>
              </View>
              <View className="px-4 py-2">
                <Picker
                  selectedValue={settings.age}
                  onValueChange={(value) => {
                    setSettings(prev => ({ ...prev, age: value }));
                  }}
                  style={{ color: 'white' }}
                  itemStyle={{ color: 'white' }}
                >
                  {AGE_OPTIONS.map((age) => (
                    <Picker.Item key={age} label={age.toString()} value={age} />
                  ))}
                </Picker>
              </View>
              <TouchableOpacity
                onPress={() => setShowAgeModal(false)}
                className="bg-blue-500 m-4 py-3 rounded-lg"
              >
                <Text className="text-white text-center font-semibold">Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Allergies Modal */}
        <Modal
          visible={showAllergiesModal}
          transparent={true}
          animationType="slide"
        >
          <View className="flex-1 bg-black/50 justify-end">
            <View className="bg-gray-800 rounded-t-3xl p-6">
              <View className="flex-row justify-between items-center mb-6">
                <Text className="text-white text-xl font-bold">Select Allergies</Text>
                <TouchableOpacity onPress={() => setShowAllergiesModal(false)}>
                  <MaterialIcons name="close" size={24} color="white" />
                </TouchableOpacity>
              </View>
              <ScrollView className="max-h-96">
                {ALLERGY_OPTIONS.map((allergy) => (
                  <TouchableOpacity
                    key={allergy}
                    onPress={() => toggleAllergy(allergy)}
                    className="flex-row items-center justify-between py-3 border-b border-gray-700"
                  >
                    <Text className="text-white text-lg">{allergy}</Text>
                    {settings.allergies.includes(allergy) && (
                      <MaterialIcons name="check" size={24} color="#3B82F6" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                onPress={() => setShowAllergiesModal(false)}
                className="bg-blue-500 py-3 rounded-lg mt-4"
              >
                <Text className="text-white text-center font-semibold">Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Smoking Status Modal (Allergies-style list) */}
        <Modal
          visible={showSmokingModal}
          transparent={true}
          animationType="slide"
        >
          <View className="flex-1 bg-black/50 justify-end">
            <View className="bg-gray-800 rounded-t-3xl p-6">
              <View className="flex-row justify-between items-center mb-6">
                <Text className="text-white text-xl font-bold">Select Smoking Status</Text>
                <TouchableOpacity onPress={() => setShowSmokingModal(false)}>
                  <MaterialIcons name="close" size={24} color="white" />
                </TouchableOpacity>
              </View>
              <ScrollView className="max-h-96">
                {["frequent", "rare", "never"].map((label) => (
                  <TouchableOpacity
                    key={label}
                    onPress={() => setSettings(prev => ({ ...prev, smokingStatus: label as 'frequent' | 'rare' | 'never' }))}
                    className="flex-row items-center justify-between py-3 border-b border-gray-700"
                  >
                    <Text className="text-white text-lg">{label}</Text>
                    {settings.smokingStatus === label && (
                      <MaterialIcons name="check" size={24} color="#3B82F6" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                onPress={() => setShowSmokingModal(false)}
                className="bg-blue-500 py-3 rounded-lg mt-4"
              >
                <Text className="text-white text-center font-semibold">Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Respiratory Problems Modal */}
        <Modal
          visible={showRespiratoryModal}
          transparent={true}
          animationType="slide"
        >
          <View className="flex-1 bg-black/50 justify-end">
            <View className="bg-gray-800 rounded-t-3xl p-6">
              <View className="flex-row justify-between items-center mb-6">
                <Text className="text-white text-xl font-bold">Select Respiratory Problem</Text>
                <TouchableOpacity onPress={() => setShowRespiratoryModal(false)}>
                  <MaterialIcons name="close" size={24} color="white" />
                </TouchableOpacity>
              </View>
              <ScrollView className="max-h-96">
                {[
                  'None',
                  'Asthma',
                  'Bronchitis',
                  'COPD',
                  'Sinusitis',
                  'Sleep Apnea',
                  'Frequent Respiratory Infections',
                ].map((label) => (
                  <TouchableOpacity
                    key={label}
                    onPress={() => setRespiratoryProblem(label)}
                    className="flex-row items-center justify-between py-3 border-b border-gray-700"
                  >
                    <Text className="text-white text-lg">{label}</Text>
                    {respiratoryProblem === label && (
                      <MaterialIcons name="check" size={24} color="#3B82F6" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                onPress={() => setShowRespiratoryModal(false)}
                className="bg-blue-500 py-3 rounded-lg mt-4"
              >
                <Text className="text-white text-center font-semibold">Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

