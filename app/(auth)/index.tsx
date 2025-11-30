import { Text, TextInput, TouchableOpacity, View, Image, Alert } from 'react-native';
import { useRouter, router } from 'expo-router';
import React, { useEffect } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { Ionicons, AntDesign } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';

export default function LoginScreen() {
    // We'll keep the useRouter for other navigation
    const hookRouter = useRouter();
    const [email, setEmail] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [showPassword, setShowPassword] = React.useState(false);
    const [error, setError] = React.useState('');
    const [loading, setLoading] = React.useState(false);
    const [googleLoading, setGoogleLoading] = React.useState(false);
    const { signIn, signInWithGoogle, user } = useAuth();
    
    // If user is already logged in, redirect to tabs
    useEffect(() => {
        if (user) {
            router.replace('/(tabs)');
        }
    }, [user]);

    return ( 
        <>  
            <StatusBar style="light" />
            <View className="flex-1 bg-[#2A52BE]">
                {/* Header Section */}
                <View className="h-1/3 bg-[black] rounded-b-[50px] justify-center" style={{ zIndex: 1 }}>
                    <View className="items-center mt-8">
                        <Image 
                            source={require('../../assets/images/eq_logo.png')}
                            className="w-64 h-64"
                            resizeMode="contain"
                        />
                    </View>
                </View>

                {/* Form Section */}
                <View className="flex-1 px-8 -mt-16" style={{ zIndex: 2 }}>
                    <View className="bg-white p-8 rounded-3xl shadow-2xl">
                        <Text className="text-[#1a1a1a] font-bold text-3xl mb-6">Welcome Back</Text>
                        <Text className="text-gray-500 mb-6">Sign in to continue</Text>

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

                        {/* Login Button */}
                        {/* Error Message */}
                        {error && (
                            <View className="mb-4">
                                <Text className="text-red-500 text-center">{error}</Text>
                            </View>
                        )}

                        <TouchableOpacity
                            onPress={() => {
                                // Simple approach - just handle basic validation and show loading
                                if (!email || !password) {
                                    Alert.alert('Error', 'Email and password are required');
                                    return;
                                }
                                
                                // Set loading and clear errors
                                setLoading(true);
                                setError('');
                                
                                // Hard timeout to ensure button doesn't stay in loading state
                                const timeout = setTimeout(() => {
                                    setLoading(false);
                                }, 5000);
                                
                                // Call sign in function
                                signIn(email, password)
                                    .then(result => {
                                        clearTimeout(timeout);
                                        
                                        if (result.error) {
                                            // Show error in alert for visibility
                                            Alert.alert(
                                                'Sign In Failed',
                                                result.error.message || 'Authentication failed'
                                            );
                                            setError(result.error.message || 'Authentication failed');
                                        } else {
                                            // Use the direct router import for navigation
                                            router.replace('/(tabs)');
                                        }
                                    })
                                    .catch(err => {
                                        clearTimeout(timeout);
                                        Alert.alert('Error', 'An unexpected error occurred');
                                        console.error('Sign in error:', err);
                                    })
                                    .finally(() => {
                                        setLoading(false);
                                    });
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
                                    {loading ? 'Signing In...' : 'Sign In'}
                                </Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        {/* Divider */}
                        <View className="flex-row items-center mb-6">
                            <View className="flex-1 h-[1px] bg-gray-300" />
                            <Text className="mx-4 text-gray-500">or use existing account</Text>
                            <View className="flex-1 h-[1px] bg-gray-300" />
                        </View>

                        {/* Social Sign In Buttons */}
                        <View className="mb-6">
                            <TouchableOpacity 
                                className="flex-row items-center justify-center bg-[#f8f8f8] py-4 rounded-2xl border border-[#e0e0e0] mb-4"
                                onPress={async () => {
                                    try {
                                        setGoogleLoading(true);
                                        setError('');
                                        const result = await signInWithGoogle();
                                        if (result.error) {
                                            Alert.alert(
                                                'Google Sign In Failed',
                                                result.error.message || 'Failed to sign in with Google'
                                            );
                                            setError(result.error.message || 'Failed to sign in with Google');
                                        }
                                    } catch (err) {
                                        Alert.alert('Error', 'An unexpected error occurred');
                                        console.error('Google sign in error:', err);
                                    } finally {
                                        setGoogleLoading(false);
                                    }
                                }}
                                disabled={googleLoading || loading}
                                style={{ opacity: (googleLoading || loading) ? 0.7 : 1 }}
                            >
                                <AntDesign name="google" size={20} color="#000" />
                                <Text className="ml-2 font-semibold">
                                    {googleLoading ? 'Connecting...' : 'Continue with Google'}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Forgot Password Link */}
                        <View className="flex-row justify-center items-center mb-4">
                            <TouchableOpacity onPress={() => router.push('/reset-password')}>
                                <Text className="text-[#4169E1] font-medium">Forgot Password?</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Signup Link */}
                        <View className="flex-row justify-center items-center">
                            <Text className="text-gray-600">Don't have an account? </Text>
                            <TouchableOpacity onPress={() => router.push('/signup')}>
                                <Text className="text-[#4169E1] font-bold">Sign Up</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </View>
        </>
    );
}
