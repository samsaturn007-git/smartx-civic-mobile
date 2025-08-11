
import { Stack, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { useAuth } from '@/providers/AuthProvider';

export default function AuthLayout() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If user is authenticated and auth is not in loading state, redirect to tabs
    if (user && !loading) {
      router.replace('/(tabs)');
    }
  }, [user, loading, router]);

  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="signup" options={{ headerShown: false, presentation: "modal" }} />
      <Stack.Screen name="reset-password" options={{ headerShown: false, presentation: "modal" }} />
      <Stack.Screen name="update-password" options={{ headerShown: false, presentation: "modal" }} />
    </Stack>
  );
}
