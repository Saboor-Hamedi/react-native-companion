import React, { useState, useCallback, useEffect } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '@/constants/Theme';
import * as SplashScreen from 'expo-splash-screen';
import AnimatedSplashScreen from '@/components/AnimatedSplashScreen';
import NotificationBanner from '@/components/ui/NotificationBanner';
import PostCreatorModal from '@/components/posts/PostCreatorModal';
import { PostCreatorProvider } from '@/services/PostCreatorContext';
import { AuthProvider } from '@/services/AuthContext';
import { ThemeProvider } from '@/services/ThemeContext';
import { NetworkProvider } from '@/services/NetworkContext';

SplashScreen.preventAutoHideAsync();

function RootApp({ isSplashAnimationComplete, setIsSplashAnimationComplete }: any) {
  const { colors } = useTheme();
  const [showPostCreator, setShowPostCreator] = useState(false);

  const openPostCreator = useCallback(() => setShowPostCreator(true), []);
  const closePostCreator = useCallback(() => setShowPostCreator(false), []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PostCreatorProvider value={{ openPostCreator }}>
        <StatusBar style={colors.expoStatusBar} />
        <NotificationBanner />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="ai" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="search" options={{ animation: 'fade' }} />
          <Stack.Screen name="auth" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack>

        <PostCreatorModal visible={showPostCreator} onClose={closePostCreator} />
      </PostCreatorProvider>

      {!isSplashAnimationComplete && (
        <AnimatedSplashScreen
          onAnimationComplete={() => setIsSplashAnimationComplete(true)}
        />
      )}
    </View>
  );
}

export default function RootLayout() {
  const [isAppReady, setIsAppReady] = useState(false);
  const [isSplashAnimationComplete, setIsSplashAnimationComplete] = useState(false);

  useEffect(() => {
    async function prepareApp() {
      try {
        await new Promise((resolve) => setTimeout(resolve, 450));
      } catch (e) {
        console.warn(e);
      } finally {
        setIsAppReady(true);
        await SplashScreen.hideAsync();
      }
    }
    prepareApp();
  }, []);

  if (!isAppReady) return null;

  return (
    <ThemeProvider>
      <NetworkProvider>
        <AuthProvider>
          <RootApp
            isSplashAnimationComplete={isSplashAnimationComplete}
            setIsSplashAnimationComplete={setIsSplashAnimationComplete}
          />
        </AuthProvider>
      </NetworkProvider>
    </ThemeProvider>
  );
}
