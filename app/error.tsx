import { View, Text, StyleSheet, Pressable } from 'react-native';
import { ErrorBoundaryProps } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

export default function GlobalError({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.container}>
      <Feather name="alert-circle" size={64} color="#EF4444" style={{ marginBottom: 20 }} />
      <Text style={styles.title}>Something went wrong!</Text>
      <Text style={styles.subtitle}>
        We encountered an unexpected error. Please try again or restart the app.
      </Text>
      {__DEV__ && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error.message}</Text>
        </View>
      )}
      <Pressable onPress={retry} style={styles.retryBtn}>
        <Text style={styles.retryBtnText}>Try Again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F8FAFC',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
  },
  errorContainer: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
    width: '100%',
  },
  errorText: {
    color: '#991B1B',
    fontSize: 12,
    fontFamily: 'Courier',
  },
  retryBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
});
