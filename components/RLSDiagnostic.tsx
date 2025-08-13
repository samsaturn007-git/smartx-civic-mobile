/**
 * RLS Diagnostic Component
 * This component helps diagnose RLS setup issues and provides guidance
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { diagnoseRLSSetup } from '@/utils/supabase';

interface DiagnosticResult {
  imagesBucketExists: boolean;
  postTableAccessible: boolean;
  postVoteTableAccessible: boolean;
  userAuthenticated: boolean;
  userId: string | null;
  errors: string[];
}

export default function RLSDiagnostic() {
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const runDiagnostic = async () => {
    setIsRunning(true);
    setResult(null);

    try {
      const diagnosticResult = await diagnoseRLSSetup();
      setResult(diagnosticResult);
    } catch (error) {
      Alert.alert(
        'Diagnostic Failed',
        error instanceof Error ? error.message : 'Unknown error occurred',
        [{ text: 'OK' }]
      );
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    runDiagnostic();
  }, []);

  const getStatusIcon = (status: boolean) => {
    return status ? 'check-circle' : 'alert-circle';
  };

  const getStatusColor = (status: boolean) => {
    return status ? '#10B981' : '#EF4444';
  };

  const getOverallStatus = () => {
    if (!result) return { status: 'unknown', message: 'Running diagnostic...' };
    
    const allGood = result.imagesBucketExists && 
                   result.postTableAccessible && 
                   result.postVoteTableAccessible && 
                   result.userAuthenticated;

    if (allGood) {
      return { status: 'good', message: 'All systems operational!' };
    } else if (result.userAuthenticated) {
      return { status: 'partial', message: 'Some issues found - RLS setup needed' };
    } else {
      return { status: 'bad', message: 'Authentication required' };
    }
  };

  const overallStatus = getOverallStatus();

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
              <MaterialCommunityIcons name="stethoscope" size={28} color="#60A5FA" />
            </View>
            <View className="flex-1">
              <Text className="text-white text-2xl font-bold">RLS Diagnostic</Text>
              <Text className="text-gray-400 text-sm mt-1">
                Check your database security setup
              </Text>
            </View>
            <TouchableOpacity
              onPress={runDiagnostic}
              disabled={isRunning}
              className="bg-blue-600/20 rounded-full p-3"
            >
              <MaterialCommunityIcons 
                name={isRunning ? "loading" : "refresh"} 
                size={20} 
                color="#60A5FA" 
              />
            </TouchableOpacity>
          </View>

          {/* Overall Status */}
          <View className={`p-4 rounded-xl ${
            overallStatus.status === 'good' ? 'bg-green-600/20' :
            overallStatus.status === 'partial' ? 'bg-yellow-600/20' :
            'bg-red-600/20'
          }`}>
            <View className="flex-row items-center">
              <MaterialCommunityIcons 
                name={
                  overallStatus.status === 'good' ? 'check-circle' :
                  overallStatus.status === 'partial' ? 'alert-circle' :
                  'close-circle'
                } 
                size={24} 
                color={
                  overallStatus.status === 'good' ? '#10B981' :
                  overallStatus.status === 'partial' ? '#F59E0B' :
                  '#EF4444'
                } 
              />
              <Text className={`font-bold text-lg ml-3 ${
                overallStatus.status === 'good' ? 'text-green-400' :
                overallStatus.status === 'partial' ? 'text-yellow-400' :
                'text-red-400'
              }`}>
                {overallStatus.message}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Diagnostic Results */}
        {result && (
          <LinearGradient
            colors={['rgba(40, 40, 40, 0.95)', 'rgba(20, 20, 20, 0.95)']}
            className="rounded-2xl p-6 mb-6 shadow-xl shadow-purple-500/10 border border-gray-700/30"
          >
            <Text className="text-white text-lg font-semibold mb-4">System Status</Text>
            
            <View className="space-y-4">
              {/* Authentication Status */}
              <View className="flex-row items-center justify-between p-3 bg-gray-800/50 rounded-xl">
                <View className="flex-row items-center flex-1">
                  <MaterialCommunityIcons 
                    name={getStatusIcon(result.userAuthenticated)} 
                    size={20} 
                    color={getStatusColor(result.userAuthenticated)} 
                  />
                  <Text className="text-gray-300 ml-3">User Authentication</Text>
                </View>
                <Text className={`text-sm ${result.userAuthenticated ? 'text-green-400' : 'text-red-400'}`}>
                  {result.userAuthenticated ? 'Authenticated' : 'Not Authenticated'}
                </Text>
              </View>

              {/* User ID */}
              {result.userId && (
                <View className="p-3 bg-gray-800/30 rounded-xl">
                  <Text className="text-gray-400 text-sm">User ID:</Text>
                  <Text className="text-gray-300 text-xs font-mono">{result.userId}</Text>
                </View>
              )}

              {/* Images Bucket */}
              <View className="flex-row items-center justify-between p-3 bg-gray-800/50 rounded-xl">
                <View className="flex-row items-center flex-1">
                  <MaterialCommunityIcons 
                    name={getStatusIcon(result.imagesBucketExists)} 
                    size={20} 
                    color={getStatusColor(result.imagesBucketExists)} 
                  />
                  <Text className="text-gray-300 ml-3">Images Storage Bucket</Text>
                </View>
                <Text className={`text-sm ${result.imagesBucketExists ? 'text-green-400' : 'text-red-400'}`}>
                  {result.imagesBucketExists ? 'Exists' : 'Missing'}
                </Text>
              </View>

              {/* Post Table */}
              <View className="flex-row items-center justify-between p-3 bg-gray-800/50 rounded-xl">
                <View className="flex-row items-center flex-1">
                  <MaterialCommunityIcons 
                    name={getStatusIcon(result.postTableAccessible)} 
                    size={20} 
                    color={getStatusColor(result.postTableAccessible)} 
                  />
                  <Text className="text-gray-300 ml-3">Post Table Access</Text>
                </View>
                <Text className={`text-sm ${result.postTableAccessible ? 'text-green-400' : 'text-red-400'}`}>
                  {result.postTableAccessible ? 'Accessible' : 'Blocked'}
                </Text>
              </View>

              {/* PostVote Table */}
              <View className="flex-row items-center justify-between p-3 bg-gray-800/50 rounded-xl">
                <View className="flex-row items-center flex-1">
                  <MaterialCommunityIcons 
                    name={getStatusIcon(result.postVoteTableAccessible)} 
                    size={20} 
                    color={getStatusColor(result.postVoteTableAccessible)} 
                  />
                  <Text className="text-gray-300 ml-3">PostVote Table Access</Text>
                </View>
                <Text className={`text-sm ${result.postVoteTableAccessible ? 'text-green-400' : 'text-red-400'}`}>
                  {result.postVoteTableAccessible ? 'Accessible' : 'Blocked'}
                </Text>
              </View>
            </View>

            {/* Errors Section */}
            {result.errors.length > 0 && (
              <View className="mt-6">
                <TouchableOpacity
                  onPress={() => setShowErrors(!showErrors)}
                  className="flex-row items-center justify-between p-3 bg-red-600/20 rounded-xl"
                >
                  <View className="flex-row items-center">
                    <MaterialCommunityIcons name="alert" size={20} color="#EF4444" />
                    <Text className="text-red-400 font-medium ml-3">
                      {result.errors.length} Error{result.errors.length > 1 ? 's' : ''} Found
                    </Text>
                  </View>
                  <MaterialCommunityIcons 
                    name={showErrors ? "chevron-up" : "chevron-down"} 
                    size={20} 
                    color="#EF4444" 
                  />
                </TouchableOpacity>

                {showErrors && (
                  <View className="mt-3 p-4 bg-gray-800/50 rounded-xl">
                    {result.errors.map((error, index) => (
                      <Text key={index} className="text-red-400 text-sm mb-2">
                        • {error}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            )}
          </LinearGradient>
        )}

        {/* Recommendations */}
        <LinearGradient
          colors={['rgba(40, 40, 40, 0.95)', 'rgba(20, 20, 20, 0.95)']}
          className="rounded-2xl p-6 shadow-xl shadow-gray-500/10 border border-gray-700/30"
        >
          <View className="flex-row items-center mb-3">
            <MaterialCommunityIcons name="lightbulb" size={20} color="#F59E0B" />
            <Text className="text-white font-semibold ml-2">Recommendations</Text>
          </View>
          
          <View className="space-y-2">
            {!result?.userAuthenticated && (
              <Text className="text-gray-400 text-sm">• Please log in to your account first</Text>
            )}
            {!result?.imagesBucketExists && (
              <Text className="text-gray-400 text-sm">• Create the "images" storage bucket in Supabase</Text>
            )}
            {!result?.postTableAccessible && (
              <Text className="text-gray-400 text-sm">• Set up RLS policies for the Post table</Text>
            )}
            {!result?.postVoteTableAccessible && (
              <Text className="text-gray-400 text-sm">• Set up RLS policies for the PostVote table</Text>
            )}
            {result?.userAuthenticated && (!result?.imagesBucketExists || !result?.postTableAccessible || !result?.postVoteTableAccessible) && (
              <Text className="text-gray-400 text-sm">• Follow the RLS Setup Guide to configure policies</Text>
            )}
          </View>
        </LinearGradient>
      </ScrollView>
    </View>
  );
}
