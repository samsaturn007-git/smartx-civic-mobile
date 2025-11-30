import { Text, TextInput, TouchableOpacity, View, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import React from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { Ionicons, AntDesign } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';

export default function SignUp() {
    const router = useRouter();
    const [email, setEmail] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [username, setUsername] = React.useState('');
    const [showPassword, setShowPassword] = React.useState(false);
    const [error, setError] = React.useState('');
    const [loading, setLoading] = React.useState(false);
    const [googleLoading, setGoogleLoading] = React.useState(false);
    const { signUp, signInWithGoogle } = useAuth();

    return (
        <>
            <StatusBar style="light" />
            <KeyboardAvoidingView 
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                className="flex-1 bg-[#2A52BE]"
            >
                {/* Header Section */}
                <View className="h-1/3 bg-[black] rounded-b-[50px] justify-center">
                    <View className="items-center mt-8">
                        <Image 
                            source={require('../../assets/images/eq_logo.png')}
                            className="w-64 h-64"
                            resizeMode="contain"
                        />
                    </View>
                </View>

                {/* Form Section */}
                <View className="flex-1 px-8 -mt-16">
                    <View className="bg-white p-8 rounded-3xl shadow-2xl">
                        <Text className="text-[#1a1a1a] font-bold text-3xl mb-6">Create Account</Text>
                        <Text className="text-gray-500 mb-6">Please fill in the details to sign up</Text>

                        {/* Username Input */}
                        <View className="mb-6">
                            <View className="flex-row items-center bg-[#f8f8f8] rounded-2xl px-4 border border-[#e0e0e0]">
                                <Ionicons name="person-outline" size={20} color="#4169E1" />
                                <TextInput
                                    placeholder="Username"
                                    className="flex-1 p-4 font-medium"
                                    value={username}
                                    onChangeText={setUsername}
                                    autoCapitalize="none"
                                    placeholderTextColor="#666"
                                />
                            </View>
                        </View>

                        {/* Email Input */}
                        <View className="mb-6">
                            <View className="flex-row items-center bg-[#f8f8f8] rounded-2xl px-4 border border-[#e0e0e0]">
                                <Ionicons name="mail-outline" size={20} color="#4169E1" />
                                <TextInput
                                    placeholder="Email"
                                    className="flex-1 p-4 font-medium"
                                    value={email}
                                    onChangeText={setEmail}
                                    autoCapitalize="none"
                                    placeholderTextColor="#666"
                                />
                            </View>
                        </View>

                        {/* Password Input */}
                        <View className="mb-8">
                            <View className="flex-row items-center bg-[#f8f8f8] rounded-2xl px-4 border border-[#e0e0e0]">
                                <Ionicons name="lock-closed-outline" size={20} color="#4169E1" />
                                <TextInput
                                    secureTextEntry={!showPassword}
                                    placeholder="Password"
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

                        {/* Error Message */}
                        {error && (
                            <View className="mb-4">
                                <Text className="text-red-500 text-center">{error}</Text>
                            </View>
                        )}

                        {/* Sign Up Button */}
                        <TouchableOpacity
                            onPress={async () => {
                                try {
                                    if (!username || !email || !password) {
                                        setError('Please fill in all fields');
                                        return;
                                    }
                                    setError('');
                                    setLoading(true);
                                    const result = await signUp(username, email, password);
                                    if (result.error) {
                                        setError(result.error.message);
                                    } else if (result.message) {
                                        // Show confirmation message and redirect to sign in
                                        alert(result.message);
                                        router.replace('/');
                                    } else {
                                        router.replace('/(tabs)');
                                    }
                                } catch (err) {
                                    setError('An unexpected error occurred');
                                    console.error(err);
                                } finally {
                                    setLoading(false);
                                }
                            }}
                            disabled={loading}
                            style={{
                                borderRadius: 16,
                                overflow: 'hidden',
                                shadowColor: '#4169E1',
                                shadowOffset: { width: 0, height: 8 },
                                shadowOpacity: 0.5,
                                shadowRadius: 10,
                                opacity: loading ? 0.7 : 1,
                                marginBottom: 24
                            }}
                        >
                            <LinearGradient
                                colors={['#4169E1', '#1e3a8a', '#0c1f4a']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={{ paddingVertical: 16 }}
                            >
                                <Text className="text-white font-bold text-lg text-center">
                                    {loading ? 'Signing Up...' : 'Sign Up'}
                                </Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        {/* Social Sign Up Divider */}
                        <View className="flex-row items-center mb-6">
                            <View className="flex-1 h-[1px] bg-gray-300" />
                            <Text className="mx-4 text-gray-500">or continue with</Text>
                            <View className="flex-1 h-[1px] bg-gray-300" />
                        </View>

                        {/* Social Sign Up Buttons */}
                        <View className="flex-row mb-6">
                            {/* Google Sign Up */}
                            <TouchableOpacity
                                className="flex-1 flex-row justify-center items-center py-4 rounded-2xl border border-gray-300 bg-white"
                                onPress={async () => {
                                    try {
                                        setGoogleLoading(true);
                                        setError('');
                                        const result = await signInWithGoogle();
                                        if (result.error) {
                                            alert(result.error.message || 'Failed to sign up with Google');
                                            setError(result.error.message || 'Failed to sign up with Google');
                                        }
                                    } catch (err) {
                                        alert('An unexpected error occurred');
                                        console.error('Google sign up error:', err);
                                    } finally {
                                        setGoogleLoading(false);
                                    }
                                }}
                                disabled={googleLoading || loading}
                                style={{ opacity: (googleLoading || loading) ? 0.7 : 1 }}
                            >
                                <AntDesign name="google" size={20} color="#000" />
                                <Text className="ml-2 font-semibold">
                                    {googleLoading ? 'Connecting...' : 'Google'}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Login Link */}
                        <View className="flex-row justify-center items-center">
                            <Text className="text-gray-600">Already have an account? </Text>
                            <TouchableOpacity onPress={() => router.push('/')}>
                                <Text className="text-[#4169E1] font-bold">Sign In</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </>
    );
}
