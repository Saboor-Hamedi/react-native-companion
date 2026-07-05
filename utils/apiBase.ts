import Constants from 'expo-constants';

/**
 * Returns the correct API base URL at call-time so it works on
 * Android physical devices with Expo Go.
 */
export function getApiBase(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // Log everything available so we can debug
  const c = Constants as any;
  const sources = {
    expoGoConfig_debuggerHost: c.expoGoConfig?.debuggerHost,
    expoConfig_hostUri: c.expoConfig?.hostUri,
    manifest2_debuggerHost: c.manifest2?.extra?.expoGo?.debuggerHost,
    manifest_debuggerHost: c.manifest?.debuggerHost,
    linkingUri: c.linkingUri,
  };
  console.log('[apiBase] Constants sources:', JSON.stringify(sources));

  // SDK 50+ Expo Go
  if (sources.expoGoConfig_debuggerHost) {
    const base = `http://${sources.expoGoConfig_debuggerHost.split('/')[0]}`;
    console.log('[apiBase] →', base);
    return base;
  }
  if (sources.expoConfig_hostUri) {
    const base = `http://${sources.expoConfig_hostUri.split('/')[0]}`;
    console.log('[apiBase] →', base);
    return base;
  }
  if (sources.manifest2_debuggerHost) {
    const base = `http://${sources.manifest2_debuggerHost.split('/')[0]}`;
    console.log('[apiBase] →', base);
    return base;
  }
  if (sources.manifest_debuggerHost) {
    const base = `http://${sources.manifest_debuggerHost.split('/')[0]}`;
    console.log('[apiBase] →', base);
    return base;
  }
  // Try to extract from linkingUri: exp://192.168.x.x:8081 → http://192.168.x.x:8081
  if (sources.linkingUri) {
    const match = sources.linkingUri.match(/exp:\/\/([^\/]+)/);
    if (match) {
      const base = `http://${match[1]}`;
      console.log('[apiBase] → from linkingUri:', base);
      return base;
    }
  }

  console.warn('[apiBase] ⚠️ Could not determine API base URL — set EXPO_PUBLIC_API_URL in .env');
  throw new Error('API base URL could not be determined. Set EXPO_PUBLIC_API_URL in .env or check your network connection.');
}
