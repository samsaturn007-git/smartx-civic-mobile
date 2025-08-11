import { Text, TextInput, TouchableOpacity, View, Image } from 'react-native';
import { useRouter } from 'expo-router';
import React from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

export default function ResetPassword() {
    const router = useRouter();
    const [email, setEmail] = React.useState('');
    const [message, setMessage] = React.useState('');
    const [error, setError] = React.useState('');
    const [loading, setLoading] = React.useState(false);
    const { resetPassword } = useAuth();

    const handleResetPassword = async () => {
        if (!email) {
            setError('Please enter your email address');
            return;
        }

        try {
            setError('');
            setMessage('');
            setLoading(true);
            const result = await resetPassword(email);
            
            if (result.error) {
                setError(result.error.message);
            } else {
                setMessage(result.message || 'Password reset instructions sent to your email');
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
                        <Text className="text-[#1a1a1a] font-bold text-3xl mb-6">Reset Password</Text>
                        <Text className="text-gray-500 mb-6">Enter your email to receive password reset instructions</Text>

                        {/* Email Input */}
                        <View className="mb-6">
                            <View className="flex-row items-center bg-[#f8f8f8] rounded-2xl px-4 border border-[#e0e0e0]">
                                <Ionicons name="mail-outline" size={20} color="#ff0077" />
                                <TextInput
                                    placeholder="Email"
                                    className="flex-1 p-4 font-medium"
                                    value={email}
                                    onChangeText={setEmail}
                                    autoCapitalize="none"
                                    keyboardType="email-address"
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

                        {/* Reset Button */}
                        <TouchableOpacity
                            className="bg-[#1a1a1a] py-4 rounded-2xl mb-6 shadow-lg"
                            onPress={handleResetPassword}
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
                                {loading ? 'Sending...' : 'Send Reset Instructions'}
                            </Text>
                        </TouchableOpacity>

                        {/* Back to Login */}
                        <View className="flex-row justify-center items-center">
                            <TouchableOpacity onPress={() => router.back()}>
                                <Text className="text-[#ff0077] font-medium">Back to Login</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </View>
        </>
    );
}