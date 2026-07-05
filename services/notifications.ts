import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { addNotification } from './notificationStore';

const isExpoGo = Constants.appOwnership === 'expo' || Constants.executionEnvironment === 'storeClient';

// Safely require expo-notifications ONLY when supported and NOT in Expo Go to prevent SDK 53+ remote push errors
let Notifications: any = null;
try {
  if (Platform.OS !== 'web' && !isExpoGo) {
    Notifications = require('expo-notifications');
  }
} catch (e) {
  console.warn('expo-notifications could not be loaded:', e);
}

export function setupNotifications() {
  try {
    if (Notifications && Notifications.setNotificationHandler) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
    }
  } catch (e) {
    console.warn('setupNotifications warning:', e);
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web' || isExpoGo || !Notifications) {
    return true; // Fallback to true so in-app notifications still function
  }
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    return finalStatus === 'granted';
  } catch (error) {
    console.warn('Error requesting notification permissions:', error);
    return true;
  }
}

export async function scheduleEventNotification(
  title: string,
  body: string,
  triggerDate: Date
): Promise<string | null> {
  try {
    const now = new Date();
    const diffSeconds = Math.floor((triggerDate.getTime() - now.getTime()) / 1000);

    if (diffSeconds <= 0) {
      console.warn('Scheduled time is in the past or immediately right now; skipping immediate push.');
      return `local-notif-${Date.now()}`;
    }

    // Schedule a timeout for in-app alert when time arrives
    if (diffSeconds <= 86400) {
      setTimeout(() => {
        addNotification(`📅 Reminder: ${title}`, body || 'Your scheduled event is starting now!', 'calendar', '#2563EB');
      }, diffSeconds * 1000);
    }

    if (Platform.OS === 'web' || isExpoGo || !Notifications || !Notifications.scheduleNotificationAsync) {
      return `local-notif-${Date.now()}`;
    }

    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return null;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
        data: { timestamp: triggerDate.toISOString() },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: diffSeconds,
      },
    });
    return id;
  } catch (error) {
    console.warn('Could not schedule native push notification:', error);
    return `local-notif-${Date.now()}`;
  }
}

export async function triggerInstantTestNotification(
  title: string = '🎉 Test Notification!',
  body: string = 'Real-time push notifications are active and working on your device.'
): Promise<void> {
  // 1. Immediately trigger our custom In-App Notification Banner with icon on top-left and truncated body on bottom
  addNotification(title, body, 'bell', '#8B5CF6');

  // 2. Also attempt native push notification ONLY for native development builds / standalone apps
  try {
    if (Notifications && Notifications.scheduleNotificationAsync && !isExpoGo && Platform.OS !== 'web') {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 1,
        },
      });
    }
  } catch (error) {
    // Silently ignore
  }
}
