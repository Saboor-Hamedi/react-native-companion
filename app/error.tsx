import { View, Text, StyleSheet, Pressable } from 'react-native';
import { ErrorBoundaryProps } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { useTheme, borderRadius } from '@/constants/Theme';

export default function GlobalError({ error, retry }: ErrorBoundaryProps) {
  const { colors, typography } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.iconBox}>
          <Feather name="alert-circle" size={34} color={colors.accent} />
        </View>
        <Text style={[styles.title, { color: colors.text, fontFamily: typography.fonts.serif }]}>
          Something went wrong
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          We encountered an unexpected error. Please try again or restart the app.
        </Text>
        {__DEV__ && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error.message}</Text>
          </View>
        )}
        <Pressable
          onPress={retry}
          style={({ pressed }) => [
            styles.retryBtn,
            { backgroundColor: colors.accent },
            pressed && { opacity: 0.9 },
          ]}
        >
          <Text style={styles.retryBtnText}>Try Again</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.card,
    backgroundColor: 'rgba(239,68,68,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14.5,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 22,
  },
  errorContainer: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderColor: 'rgba(239,68,68,0.3)',
    borderWidth: 1,
    padding: 12,
    borderRadius: borderRadius.card,
    marginBottom: 22,
    width: '100%',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  retryBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: borderRadius.card,
    alignItems: 'center',
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
