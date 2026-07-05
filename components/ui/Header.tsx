import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import { useRouter, usePathname } from 'expo-router';
import { useAuth } from '@/services/AuthContext';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  userName?: string;
  avatarUri?: string;
}

export default function Header({
  title,
  subtitle,
  userName = 'Alex',
  avatarUri,
}: HeaderProps) {
  const insets = useSafeAreaInsets();
  const { colors, typography } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const displayTitle = title || (user ? `Good Morning, ${user.fullName.split(' ')[0]}` : 'Welcome to Companion');
  const displaySubtitle = subtitle || 'Your daily companion is ready.';

  const handleAvatarPress = () => {
    if (pathname !== '/(tabs)/profile' && pathname !== '/profile') {
      router.push('/(tabs)/profile');
    }
  };

  const handleAuthAction = async () => {
    if (user) {
      await logout();
      router.replace('/(tabs)/posts'); // Force navigate to front page on logout
    } else {
      router.push('/auth');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 16 }]}>
      <View style={[styles.textContainer, { flexDirection: 'row', alignItems: 'center' }]}>
        <Pressable 
          onPress={() => router.replace('/')}
          style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1, flexDirection: 'row', alignItems: 'center' }]}
        >
          {!title && (
            <Image 
              source={require('@/assets/images/splash.png')} 
              style={{ width: 36, height: 36, borderRadius: 18, marginRight: 10 }}
            />
          )}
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
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={handleAuthAction} style={styles.authSolidBtn}>
          <Text style={[styles.authText, { color: '#FFFFFF' }]}>
            {user ? 'Logout' : 'Sign In'}
          </Text>
        </Pressable>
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
  textContainer: {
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
  avatarButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  authSolidBtn: {
    marginRight: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#0F172A',
  },
  authTextBtn: {
    marginRight: 16,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  authText: {
    fontSize: 14,
    fontWeight: '700',
  }
});
