import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Returns the API base URL at call-time:
 * - Production: uses EXPO_PUBLIC_API_URL (HTTPS deployed server)
 * - Web: uses the current browser origin (window.location.origin)
 * - Native dev: automatically derives local Metro server host for Expo Go / devices
 */
export function getApiBase(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }

  const c = Constants as any;
  const hostCandidate =
    c.expoGoConfig?.debuggerHost ||
    c.expoConfig?.hostUri ||
    c.manifest2?.extra?.expoGo?.debuggerHost ||
    c.manifest?.debuggerHost;

  if (hostCandidate) {
    return `http://${String(hostCandidate).split('/')[0]}`;
  }

  if (typeof c.linkingUri === 'string') {
    const match = c.linkingUri.match(/exp:\/\/([^\/]+)/);
    if (match) {
      return `http://${match[1]}`;
    }
  }

  return '';
}
