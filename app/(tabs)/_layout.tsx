import React from 'react';
import { Tabs } from 'expo-router';
import { useAuth } from '@/services/AuthContext';
import BottomTabBar from '@/components/navigation/BottomTabBar';

export default function TabLayout() {
  const { isLoading } = useAuth();

  if (isLoading) return null;

  return (
    <Tabs
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Feed' }} />
      <Tabs.Screen name="lessons" />
      <Tabs.Screen name="chat" />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
