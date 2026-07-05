import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import * as SplashScreen from 'expo-splash-screen';
import AnimatedSplashScreen from '@/components/AnimatedSplashScreen';
import NotificationBanner from '@/components/ui/NotificationBanner';
import PostCreatorModal from '@/components/PostCreatorModal';
import { PostCreatorProvider } from '@/services/PostCreatorContext';
import { AuthProvider, useAuth } from '@/services/AuthContext';

// Prevent native splash screen from hiding immediately
SplashScreen.preventAutoHideAsync();
const HIDE_FAB_ROUTES = ['/chat', '/post/', '/search'];

function RootApp({ isSplashAnimationComplete, setIsSplashAnimationComplete }: any) {
  const { colors } = useTheme();
  const pathname = usePathname();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [showPostCreator, setShowPostCreator] = useState(false);

  const openPostCreator = useCallback(() => setShowPostCreator(true), []);
  const closePostCreator = useCallback(() => setShowPostCreator(false), []);

  // Only show the FAB if the user is an admin
  const showFab = user?.role === 'admin' && !HIDE_FAB_ROUTES.some((route) => pathname.includes(route));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PostCreatorProvider value={{ openPostCreator }}>
        <StatusBar style="light" />
        <NotificationBanner />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="auth" options={{ presentation: 'modal' }} />
        </Stack>

        {showFab && (
          <Pressable
            onPress={openPostCreator}
            style={({ pressed }) => [
              styles.fab,
              { bottom: insets.bottom > 0 ? insets.bottom + 40 : 50 },
              { transform: [{ scale: pressed ? 0.88 : 1 }] },
            ]}
          >
            <View style={styles.fabInner}>
              <Feather name="plus" size={24} color="#FFFFFF" />
            </View>
          </Pressable>
        )}

        <PostCreatorModal
          visible={showPostCreator}
          onClose={closePostCreator}
        />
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
        await new Promise(resolve => setTimeout(resolve, 500)); 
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
    <AuthProvider>
      <RootApp 
        isSplashAnimationComplete={isSplashAnimationComplete} 
        setIsSplashAnimationComplete={setIsSplashAnimationComplete} 
      />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    left: '50%',
    marginLeft: -30, // half of width to center
    bottom: 50, // Floating exactly over the spacer in the TabBar
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
    backgroundColor: '#EF4444',
    elevation: 10,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  fabInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
