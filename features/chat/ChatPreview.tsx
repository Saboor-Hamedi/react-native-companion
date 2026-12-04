import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '@/constants/Theme';
import FeatureCard from '@/components/ui/FeatureCard';
import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';

export default function ChatPreview() {
  const { colors, typography } = useTheme();
  const router = useRouter();

  return (
    <FeatureCard
      gradientColors={[colors.primary, colors.accent]}
      contentStyle={styles.cardContent}
      onPress={() => router.push('/(tabs)/lessons')}
    >
      <View style={styles.headerRow}>
        <Feather name="message-square" size={22} color="#FFFFFF" style={styles.icon} />
        <Text style={[styles.title, { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold }]}>
          AI Language Tutor
        </Text>
      </View>

      <Text style={[styles.subtitle, { fontSize: typography.sizes.md, lineHeight: 20 }]}>
        Practice Spanish & Tech:{"\n"}Interactive sessions
      </Text>

      <Pressable
        style={({ pressed }) => [
          styles.button,
          { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        ]}
        onPress={() => router.push('/(tabs)/lessons')}
        accessibilityRole="button"
        accessibilityLabel="Start Lesson"
      >
        <Text style={[styles.buttonText, { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold }]}>
          Start Lesson
        </Text>
      </Pressable>
    </FeatureCard>
  );
}

const styles = StyleSheet.create({
  cardContent: {
    padding: 22,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  icon: {
    marginRight: 10,
  },
  title: {
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 20,
  },
  button: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingVertical: 9,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonText: {
    color: '#0F172A',
  },
});
