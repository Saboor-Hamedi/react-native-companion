import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/constants/Theme';
import { useRouter, usePathname } from 'expo-router';
import { useAuth } from '@/services/AuthContext';
import Feather from '@expo/vector-icons/Feather';
import React from 'react';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  userName?: string;
  avatarUri?: string;
  leftNode?: React.ReactNode;
  rightNode?: React.ReactNode;
  centerNode?: React.ReactNode;
  backgroundColor?: string;
}

export default function Header({
  title,
  subtitle,
  userName = 'Alex',
  avatarUri,
  leftNode,
  rightNode,
  centerNode,
  backgroundColor,
}: HeaderProps) {
  const insets = useSafeAreaInsets();
  const { colors, typography } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const displayTitle = title || (user ? `Good Morning, ${user.fullName.split(' ')[0]}` : 'Welcome to Companion');
  const displaySubtitle = subtitle || 'Your daily companion is ready.';

  const handleAuthAction = async () => {
    if (user) {
      await logout();
      router.replace('/(tabs)/feed'); // Force navigate to front page on logout
    } else {
      router.push('/auth');
    }
  };

  const renderDefaultLeft = () => {
    if (title || centerNode) return null;
    return (
      <Image 
        source={require('@/assets/images/splash.png')} 
        style={{ width: 36, height: 36, borderRadius: 18, marginRight: 10 }}
      />
    );
  };

  const renderDefaultCenter = () => {
    return (
      <View>
        <Text
          style={[
            styles.greeting,
            { color: colors.text, fontSize: 18, fontWeight: typography.weights.bold },
          ]}
        >
          {displayTitle}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary, fontSize: 12 }]}>
          {displaySubtitle}
        </Text>
      </View>
    );
  };

  const renderDefaultRight = () => {
    return (
      <Pressable 
        onPress={handleAuthAction} 
        style={({ pressed }) => [
          styles.iconBtn,
          { 
            backgroundColor: colors.card,
            borderColor: colors.border,
            opacity: pressed ? 0.7 : 1 
          }
        ]}
      >
        <Feather name={user ? 'log-out' : 'log-in'} size={20} color={colors.text} />
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: backgroundColor || colors.background, paddingTop: insets.top + 16 }]}>
      <View style={[styles.leftAndCenterContainer, { flexDirection: 'row', alignItems: 'center' }]}>
        {leftNode !== undefined ? leftNode : (
          !centerNode && (
            <Pressable 
              onPress={() => router.replace('/')}
              style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1, flexDirection: 'row', alignItems: 'center' }]}
            >
              {renderDefaultLeft()}
            </Pressable>
          )
        )}
        
        {centerNode !== undefined ? (
          <View style={{ flex: 1, marginLeft: leftNode ? 12 : 0 }}>
            {centerNode}
          </View>
        ) : (
          <Pressable 
            onPress={() => router.replace('/')}
            style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1, flexDirection: 'row', alignItems: 'center' }]}
          >
            {renderDefaultCenter()}
          </Pressable>
        )}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {rightNode !== undefined ? rightNode : renderDefaultRight()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  leftAndCenterContainer: {
    flex: 1,
    marginRight: 12,
  },
  greeting: {
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontWeight: '400',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  }
});
