import { createContext, useContext, useEffect, useState } from 'react';
import { AUTH_STORAGE_KEY, quickmedApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const onUnauthorized = () => setCustomer(null);
    window.addEventListener('quickmed:unauthorized', onUnauthorized);
    return () => window.removeEventListener('quickmed:unauthorized', onUnauthorized);
  }, []);

  const persist = (data) => {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
    setCustomer(data);
    return data;
  };

  const login = async (email, password) => {
    const res = await quickmedApi.login({ email, password });
    if (!res?.success || !res.data?.token) {
      throw new Error(res?.message || 'Login failed');
    }
    return persist(res.data);
  };

  const register = async (payload) => {
    const res = await quickmedApi.register(payload);
    if (!res?.success || !res.data?.token) {
      throw new Error(res?.message || 'Registration failed');
    }
    return persist(res.data);
  };

  const refreshProfile = async () => {
    const res = await quickmedApi.getProfile();
    if (res?.success && res.data) {
      setCustomer((prev) => {
        const next = { ...prev, ...res.data };
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
    }
  };

  const logout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setCustomer(null);
  };

  return (
    <AuthContext.Provider
      value={{
        customer,
        isAuthenticated: Boolean(customer?.token),
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
