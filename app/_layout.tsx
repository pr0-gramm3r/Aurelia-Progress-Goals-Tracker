import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { Outfit_600SemiBold, Outfit_700Bold } from '@expo-google-fonts/outfit';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_600SemiBold,
} from '@expo-google-fonts/jetbrains-mono';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { WorkspaceProvider } from '@/components/WorkspaceProvider';
import { AuthModal } from '@/components/AuthModal';
import { SkeletonScreen } from '@/components/SkeletonScreen';
import { Colors } from '@/src/constants/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Outfit_600SemiBold,
    Outfit_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    JetBrainsMono_400Regular,
    JetBrainsMono_600SemiBold,
  });

  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
      // Small delay for smooth transition
      setTimeout(() => setAppReady(true), 300);
    }
  }, [fontsLoaded, fontError]);

  // Show skeleton while fonts load
  if (!fontsLoaded && !fontError) {
    return (
      <SafeAreaProvider>
        <SkeletonScreen />
      </SafeAreaProvider>
    );
  }

  // Show skeleton during initial app ready transition
  if (!appReady) {
    return (
      <SafeAreaProvider>
        <SkeletonScreen />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <WorkspaceProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
        <AuthModal />
      </WorkspaceProvider>
    </SafeAreaProvider>
  );
}
