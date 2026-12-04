import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  LESSON_PROGRESS: '@companion_lesson_progress',
  USER_PREFS: '@companion_user_prefs',
  BOOKMARKS: '@companion_bookmarks',
};

export async function saveItem<T>(key: string, value: T): Promise<void> {
  try {
    const jsonValue = JSON.stringify(value);
    await AsyncStorage.setItem(key, jsonValue);
  } catch (error) {
    console.error(`Error saving item for key ${key}:`, error);
  }
}

export async function loadItem<T>(key: string, defaultValue: T): Promise<T> {
  try {
    const jsonValue = await AsyncStorage.getItem(key);
    return jsonValue != null ? JSON.parse(jsonValue) : defaultValue;
  } catch (error) {
    console.error(`Error loading item for key ${key}:`, error);
    return defaultValue;
  }
}

export async function removeItem(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.error(`Error removing item for key ${key}:`, error);
  }
}
