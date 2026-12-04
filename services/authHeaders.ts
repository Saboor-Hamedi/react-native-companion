import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = '@companion_auth_token_v1';
let cachedToken: string | null = null;

export async function saveAuthToken(token?: string | null): Promise<void> {
  if (!token) return;
  cachedToken = token;
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } catch {}
}

export async function clearAuthToken(): Promise<void> {
  cachedToken = null;
  try {
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export async function getAuthToken(): Promise<string | null> {
  if (cachedToken) return cachedToken;
  try {
    const stored = await AsyncStorage.getItem(TOKEN_KEY);
    cachedToken = stored;
    return stored;
  } catch {
    return null;
  }
}

export async function getAuthHeaders(
  extra: Record<string, string> = {}
): Promise<Record<string, string>> {
  const token = await getAuthToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}
