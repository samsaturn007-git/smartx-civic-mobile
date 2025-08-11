import { Text, TextInput, TouchableOpacity, View, Image } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

export default function UpdatePassword() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const [password, setPassword] = React.useState('');
    const [confirmPassword, setConfirmPassword] = React.useState('');
    const [showPassword, setShowPassword] = React.useState(false);
    const [message, setMessage] = React.useState('');
    const [error, setError] = React.useState('');
    const [loading, setLoading] = React.useState(false);
    const { updatePassword } = useAuth();

    const handleUpdatePassword = async () => {
        if (!password) {
            setError('Please enter a new password');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        try {
            setError('');
            setMessage('');
            setLoading(true);
            const result = await updatePassword(password);
            
            if (result.error) {
                setError(result.error.message);
            } else {
                setMessage('Password updated successfully');
                // Redirect to login after 2 seconds
                setTimeout(() => {
                    router.replace('/');
                }, 2000);
            }
        } catch (err) {
            setError('An unexpected error occurred');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <StatusBar style="light" />
            <View className="flex-1 bg-[#f5f5f5]">
                {/* Header Section */}
                <View className="h-1/3 bg-[black] rounded-b-[50px] justify-center">
                    <View className="items-center mt-8">
                        <Image 
                            source={require('../../assets/images/eq_logo.png')}
                            className="w-28 h-28"
                            resizeMode="contain"
                        />
                    </View>
                </View>

                {/* Form Section */}
                <View className="flex-1 px-8 -mt-16">
                    <View className="bg-white p-8 rounded-3xl shadow-2xl">
                        <Text className="text-[#1a1a1a] font-bold text-3xl mb-6">Update Password</Text>
                        <Text className="text-gray-500 mb-6">Enter your new password</Text>

                        {/* Password Input */}
                        <View className="mb-6">
                            <View className="flex-row items-center bg-[#f8f8f8] rounded-2xl px-4 border border-[#e0e0e0]">
                                <Ionicons name="lock-closed-outline" size={20} color="#ff0077" />
                                <TextInput
                                    secureTextEntry={!showPassword}
                                    placeholder="New Password"
                                    className="flex-1 p-4 font-medium"
                                    value={password}
                                    onChangeText={setPassword}
                                    placeholderTextColor="#666"
                                />
                                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                    <Ionicons 
                                        name={showPassword ? "eye-outline" : "eye-off-outline"} 
                                        size={20} 
                                        color="#666" 
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Confirm Password Input */}
                        <View className="mb-6">
                            <View className="flex-row items-center bg-[#f8f8f8] rounded-2xl px-4 border border-[#e0e0e0]">
                                <Ionicons name="lock-closed-outline" size={20} color="#ff0077" />
                                <TextInput
                                    secureTextEntry={!showPassword}
                                    placeholder="Confirm Password"
                                    className="flex-1 p-4 font-medium"
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    placeholderTextColor="#666"
                                />
                            </View>
                        </View>

                        {/* Error Message */}
                        {error && (
                            <View className="mb-4">
                                <Text className="text-red-500 text-center">{error}</Text>
                            </View>
                        )}

                        {/* Success Message */}
                        {message && (
                            <View className="mb-4">
                                <Text className="text-green-500 text-center">{message}</Text>
                            </View>
                        )}

                        {/* Update Button */}
                        <TouchableOpacity
                            className="bg-[#1a1a1a] py-4 rounded-2xl mb-6 shadow-lg"
                            onPress={handleUpdatePassword}
                            disabled={loading}
                            style={{
                                shadowColor: '#ff0077',
                                shadowOffset: { width: 0, height: 4 },
                                shadowOpacity: 0.3,
                                shadowRadius: 5,
                                opacity: loading ? 0.7 : 1,
                            }}
                        >
                            <Text className="text-white font-bold text-lg text-center">
                                {loading ? 'Updating...' : 'Update Password'}
                            </Text>
                        </TouchableOpacity>

                        {/* Back to Login */}
                        <View className="flex-row justify-center items-center">
                            <TouchableOpacity onPress={() => router.replace('/')}>
                                <Text className="text-[#ff0077] font-medium">Back to Login</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </View>
        </>
    );
}