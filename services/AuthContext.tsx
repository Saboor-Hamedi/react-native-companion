import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBase } from '@/utils/apiBase';
import { saveAuthToken, clearAuthToken } from '@/services/authHeaders';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
  avatarUrl?: string;
}

interface AuthContextData {
  user: User | null;
  isLoading: boolean;
  login: (user: User, token?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User, token?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadSession() {
      try {
        const storedUser = await AsyncStorage.getItem('@companion_user_session');
        if (storedUser) {
          const parsed: User = JSON.parse(storedUser);
          setUser(parsed);
          // Silently sync latest role, profile & signed session token from server
          if (parsed?.id) {
            fetch(`${getApiBase()}/api/auth/profile?userId=${encodeURIComponent(parsed.id)}`)
              .then((r) => (r.ok ? r.json() : null))
              .then((data) => {
                if (data?.user?.id) {
                  setUser(data.user);
                  AsyncStorage.setItem('@companion_user_session', JSON.stringify(data.user)).catch(() => {});
                }
                if (data?.token) {
                  saveAuthToken(data.token);
                }
              })
              .catch(() => {});
          }
        }
      } catch (err) {
        console.error('Failed to load session:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadSession();
  }, []);

  const login = async (userData: User, token?: string) => {
    setUser(userData);
    await AsyncStorage.setItem('@companion_user_session', JSON.stringify(userData));
    if (token) await saveAuthToken(token);
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem('@companion_user_session');
    await clearAuthToken();
  };

  const updateUser = async (userData: User, token?: string) => {
    setUser(userData);
    await AsyncStorage.setItem('@companion_user_session', JSON.stringify(userData));
    if (token) await saveAuthToken(token);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
