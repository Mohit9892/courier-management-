import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { apiRequest } from '../lib/api';
import type { UserProfile, UserRole } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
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
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const login = useCallback(
    async (params: { email: string; password: string; role?: UserRole }) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/login', {
        method: 'POST',
        body: params,
      });
      setToken(res.token);
      setUser(res.user);
      return res.user;
    },
    [],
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
      setToken(res.token);
      setUser(res.user);
      return res.user;
    },
    [],
  );

  const claimAdmin = useCallback(
    async (params: { name: string; email: string; password: string }) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/claim-admin', {
        method: 'POST',
        body: params,
      });
      setToken(res.token);
      setUser(res.user);
      return res.user;
    },
    [],
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, token, login, register, claimAdmin, logout }),
    [user, token, login, register, claimAdmin, logout],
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
