
import { Stack } from 'expo-router';
import React from 'react';


export default function () {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="signup" options={{ headerShown: false, presentation: "modal" }} />
      <Stack.Screen name="reset-password" options={{ headerShown: false, presentation: "modal" }} />
      <Stack.Screen name="update-password" options={{ headerShown: false, presentation: "modal" }} />
    </Stack>
  );
}
