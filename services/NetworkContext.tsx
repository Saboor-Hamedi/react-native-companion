import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { AppState, Platform } from 'react-native';

interface NetworkContextValue {
  isOnline: boolean;
  justReconnected: boolean;
  checkConnection: () => Promise<boolean>;
}

const NetworkContext = createContext<NetworkContextValue>({
  isOnline: true,
  justReconnected: false,
  checkConnection: async () => true,
});

async function probeConnectivity(): Promise<boolean> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    // Lightweight connectivity check using Supabase or a fast 204 endpoint
    const probeUrl =
      process.env.EXPO_PUBLIC_SUPABASE_URL
        ? `${process.env.EXPO_PUBLIC_SUPABASE_URL.replace(/\/$/, '')}/rest/v1/`
        : 'https://clients3.google.com/generate_204';

    await fetch(probeUrl, {
      method: 'HEAD',
      mode: Platform.OS === 'web' ? 'no-cors' : undefined,
      cache: 'no-store',
      signal: controller.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const initialOnline =
    Platform.OS === 'web' && typeof navigator !== 'undefined' ? navigator.onLine : true;

  const [isOnline, setIsOnline] = useState<boolean>(initialOnline);
  const [justReconnected, setJustReconnected] = useState<boolean>(false);
  const wasOfflineRef = useRef<boolean>(!initialOnline);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyStatus = useCallback((online: boolean) => {
    setIsOnline((prev) => {
      if (prev === online) return prev;
      if (!online) {
        wasOfflineRef.current = true;
        setJustReconnected(false);
        if (reconnectTimerRef.current) {
          clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = null;
        }
      } else if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setJustReconnected(true);
        if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = setTimeout(() => {
          setJustReconnected(false);
        }, 3500);
      }
      return online;
    });
  }, []);

  const checkConnection = useCallback(async () => {
    const ok = await probeConnectivity();
    applyStatus(ok);
    return ok;
  }, [applyStatus]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const handleOnline = () => applyStatus(true);
      const handleOffline = () => applyStatus(false);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);

      // Periodic verification in case Wi-Fi drops while browser still thinks online
      const interval = setInterval(() => {
        if (navigator.onLine === false) {
          applyStatus(false);
        } else {
          probeConnectivity().then(applyStatus);
        }
      }, 12000);

      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
        clearInterval(interval);
      };
    }

    // Native (iOS / Android): check on mount, foreground resume, and periodic interval
    checkConnection();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkConnection();
      }
    });

    const interval = setInterval(() => {
      checkConnection();
    }, 8000);

    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, [applyStatus, checkConnection]);

  useEffect(() => {
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    };
  }, []);

  return (
    <NetworkContext.Provider value={{ isOnline, justReconnected, checkConnection }}>
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork() {
  return useContext(NetworkContext);
}
