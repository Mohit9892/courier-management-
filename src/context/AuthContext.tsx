import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiRequest } from '../lib/api';
import type { UserProfile, UserRole } from '../types';

const TOKEN_STORAGE_KEY = 'swiftship_auth_token';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  authLoading: boolean;
  login: (params: { email: string; password: string; role?: UserRole }) => Promise<UserProfile>;
  register: (params: {
    role: 'customer' | 'staff';
    name: string;
    email: string;
    phone: string;
    address: string;
    password: string;
    vehicleType?: string;
    vehiclePlate?: string;
    hubCity?: string;
  }) => Promise<UserProfile>;
  claimAdmin: (params: { name: string; email: string; password: string }) => Promise<UserProfile>;
  updateProfile: (params: {
    name: string;
    phone: string;
    address: string;
    vehicleType?: string;
    vehiclePlate?: string;
    hubCity?: string;
  }) => Promise<UserProfile>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(token));

  useEffect(() => {
    if (!token) {
      setAuthLoading(false);
      return;
    }
    let cancelled = false;
    apiRequest<{ user: UserProfile }>('/auth/me', { token })
      .then((res) => {
        if (!cancelled) setUser(res.user);
      })
      .catch(() => {
        if (!cancelled) {
          setToken(null);
          setUser(null);
          try {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
          } catch {
            // ignore storage errors
          }
        }
      })
      .finally(() => {
        if (!cancelled) setAuthLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const persistSession = useCallback((nextToken: string, nextUser: UserProfile) => {
    setToken(nextToken);
    setUser(nextUser);
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } catch {
      // ignore storage errors
    }
  }, []);

  const login = useCallback(
    async (params: { email: string; password: string; role?: UserRole }) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/login', {
        method: 'POST',
        body: params,
      });
      persistSession(res.token, res.user);
      return res.user;
    },
    [persistSession],
  );

  const register = useCallback(
    async (params: {
      role: 'customer' | 'staff';
      name: string;
      email: string;
      phone: string;
      address: string;
      password: string;
      vehicleType?: string;
      vehiclePlate?: string;
      hubCity?: string;
    }) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/register', {
        method: 'POST',
        body: params,
      });
      persistSession(res.token, res.user);
      return res.user;
    },
    [persistSession],
  );

  const claimAdmin = useCallback(
    async (params: { name: string; email: string; password: string }) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/claim-admin', {
        method: 'POST',
        body: params,
      });
      persistSession(res.token, res.user);
      return res.user;
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const updateProfile = useCallback(
    async (params: {
      name: string;
      phone: string;
      address: string;
      vehicleType?: string;
      vehiclePlate?: string;
      hubCity?: string;
    }) => {
      if (!token) throw new Error('Not authenticated.');
      const res = await apiRequest<{ user: UserProfile }>('/auth/profile', {
        method: 'PATCH',
        token,
        body: params,
      });
      setUser(res.user);
      return res.user;
    },
    [token],
  );

  const value = useMemo(
    () => ({ user, token, authLoading, login, register, claimAdmin, updateProfile, logout }),
    [user, token, authLoading, login, register, claimAdmin, updateProfile, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
