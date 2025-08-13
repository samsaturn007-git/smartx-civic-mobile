/**
 * RLS Setup Component
 * This component provides a UI to set up Row Level Security policies
 * for the image upload and community feed functionality
 */

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { setupAllRLSPolicies, RLSSetupResult } from '@/utils/setupRLS';

interface RLSSetupProps {
  onComplete?: (success: boolean) => void;
}

export default function RLSSetup({ onComplete }: RLSSetupProps) {
  const [isSetupRunning, setIsSetupRunning] = useState(false);
  const [setupResult, setSetupResult] = useState<RLSSetupResult | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const runSetup = async () => {
    setIsSetupRunning(true);
    setSetupResult(null);

    try {
      const result = await setupAllRLSPolicies();
      setSetupResult(result);
      
      if (result.success) {
        Alert.alert(
          'Setup Complete!',
          'RLS policies have been configured successfully. You can now upload images and create posts.',
          [{ text: 'OK', onPress: () => onComplete?.(true) }]
        );
      } else {
        Alert.alert(
          'Setup Issues',
          'Some policies failed to set up. Check the details below.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setSetupResult({
        success: false,
        message: 'Setup failed with error',
        errors: [errorMessage]
      });
      
      Alert.alert(
        'Setup Failed',
        `An error occurred: ${errorMessage}`,
        [{ text: 'OK' }]
      );
    } finally {
      setIsSetupRunning(false);
    }
  };

  return (
    <View className="flex-1 bg-gray-900 p-6">
      <LinearGradient
        colors={['rgba(37, 99, 235, 0.3)', 'rgba(16, 185, 129, 0.2)', 'rgba(0, 0, 0, 0)']}
        style={{ position: 'absolute', width: '100%', height: 400 }}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={['rgba(30, 41, 59, 0.95)', 'rgba(15, 23, 42, 0.95)']}
          className="rounded-2xl p-6 mb-6 shadow-2xl shadow-blue-500/20 border border-gray-700/30"
        >
          <View className="flex-row items-center mb-4">
            <View className="bg-blue-600/20 rounded-full p-3 mr-4">
              <MaterialCommunityIcons name="shield-check" size={28} color="#60A5FA" />
            </View>
            <View className="flex-1">
              <Text className="text-white text-2xl font-bold">RLS Setup Required</Text>
              <Text className="text-gray-400 text-sm mt-1">
                Configure Row Level Security policies for image uploads
              </Text>
            </View>
          </View>

          <Text className="text-gray-300 text-base leading-6">
            To enable image uploads and community features, we need to set up proper security policies 
            in your Supabase database. This is a one-time setup that ensures users can only access 
            their own data while allowing public viewing of community posts.
          </Text>
        </LinearGradient>

        {/* What will be set up */}
        <LinearGradient
          colors={['rgba(40, 40, 40, 0.95)', 'rgba(20, 20, 20, 0.95)']}
          className="rounded-2xl p-6 mb-6 shadow-xl shadow-purple-500/10 border border-gray-700/30"
        >
          <Text className="text-white text-lg font-semibold mb-4">What will be configured:</Text>
          
          <View className="space-y-3">
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="database" size={20} color="#10B981" />
              <Text className="text-gray-300 ml-3 flex-1">Create 'images' storage bucket</Text>
            </View>
            
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="folder-upload" size={20} color="#10B981" />
              <Text className="text-gray-300 ml-3 flex-1">User folder upload permissions</Text>
            </View>
            
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="eye" size={20} color="#10B981" />
              <Text className="text-gray-300 ml-3 flex-1">Public read access for community feed</Text>
            </View>
            
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="post" size={20} color="#10B981" />
              <Text className="text-gray-300 ml-3 flex-1">Post creation and voting policies</Text>
            </View>
            
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="security" size={20} color="#10B981" />
              <Text className="text-gray-300 ml-3 flex-1">Row Level Security enforcement</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Setup Button */}
        <TouchableOpacity
          onPress={runSetup}
          disabled={isSetupRunning}
          className={`rounded-2xl shadow-2xl mb-6 ${isSetupRunning ? 'opacity-50' : ''}`}
        >
          <LinearGradient
            colors={isSetupRunning 
              ? ['#6B7280', '#4B5563'] 
              : ['#3B82F6', '#2563EB', '#1D4ED8']
            }
            className="px-8 py-5 rounded-2xl"
          >
            <View className="flex-row items-center justify-center">
              {isSetupRunning ? (
                <>
                  <MaterialCommunityIcons name="loading" size={24} color="white" />
                  <Text className="text-white font-bold text-lg ml-3">Setting up...</Text>
                </>
              ) : (
                <>
                  <MaterialCommunityIcons name="rocket-launch" size={24} color="white" />
                  <Text className="text-white font-bold text-lg ml-3">Run Setup</Text>
                </>
              )}
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Results */}
        {setupResult && (
          <LinearGradient
            colors={setupResult.success 
              ? ['rgba(16, 185, 129, 0.2)', 'rgba(5, 150, 105, 0.2)']
              : ['rgba(239, 68, 68, 0.2)', 'rgba(220, 38, 38, 0.2)']
            }
            className="rounded-2xl p-6 mb-6 border border-gray-700/30"
          >
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center">
                <MaterialCommunityIcons 
                  name={setupResult.success ? "check-circle" : "alert-circle"} 
                  size={24} 
                  color={setupResult.success ? "#10B981" : "#EF4444"} 
                />
                <Text className={`font-bold text-lg ml-3 ${
                  setupResult.success ? 'text-green-400' : 'text-red-400'
                }`}>
                  {setupResult.success ? 'Setup Successful!' : 'Setup Issues'}
                </Text>
              </View>
              
              {setupResult.errors && (
                <TouchableOpacity
                  onPress={() => setShowDetails(!showDetails)}
                  className="bg-gray-700/50 rounded-full p-2"
                >
                  <MaterialCommunityIcons 
                    name={showDetails ? "chevron-up" : "chevron-down"} 
                    size={20} 
                    color="#9CA3AF" 
                  />
                </TouchableOpacity>
              )}
            </View>

            <Text className="text-gray-300 mb-3">{setupResult.message}</Text>

            {showDetails && setupResult.errors && (
              <View className="bg-gray-800/50 rounded-xl p-4">
                <Text className="text-red-400 font-medium mb-2">Error Details:</Text>
                {setupResult.errors.map((error, index) => (
                  <Text key={index} className="text-gray-400 text-sm mb-1">
                    • {error}
                  </Text>
                ))}
              </View>
            )}
          </LinearGradient>
        )}

        {/* Manual Setup Instructions */}
        <LinearGradient
          colors={['rgba(40, 40, 40, 0.95)', 'rgba(20, 20, 20, 0.95)']}
          className="rounded-2xl p-6 shadow-xl shadow-gray-500/10 border border-gray-700/30"
        >
          <View className="flex-row items-center mb-3">
            <MaterialCommunityIcons name="information" size={20} color="#60A5FA" />
            <Text className="text-white font-semibold ml-2">Alternative Setup</Text>
          </View>
          
          <Text className="text-gray-400 text-sm leading-5">
            If the automated setup fails, you can manually apply the policies using the 
            fix-rls-policies.sql file in your Supabase dashboard's SQL Editor, or contact 
            your database administrator for assistance.
          </Text>
        </LinearGradient>
      </ScrollView>
    </View>
  );
}
