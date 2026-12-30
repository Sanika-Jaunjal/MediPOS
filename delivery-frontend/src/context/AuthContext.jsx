import { createContext, useContext, useEffect, useState } from 'react';
import { DELIVERY_AUTH_KEY, deliveryApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [partner, setPartner] = useState(() => {
    try {
      const raw = localStorage.getItem(DELIVERY_AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const onUnauth = () => setPartner(null);
    window.addEventListener('delivery:unauthorized', onUnauth);
    return () => window.removeEventListener('delivery:unauthorized', onUnauth);
  }, []);

  const persist = (data) => {
    localStorage.setItem(DELIVERY_AUTH_KEY, JSON.stringify(data));
    setPartner(data);
    return data;
  };

  const login = async (email, password) => {
    const res = await deliveryApi.login({ email, password });
    return persist(res.data);
  };

  const register = async (payload) => {
    const res = await deliveryApi.register(payload);
    return persist(res.data);
  };

  const refreshProfile = async () => {
    const res = await deliveryApi.getMe();
    if (res?.data) {
      setPartner((prev) => {
        const next = { ...prev, ...res.data };
        localStorage.setItem(DELIVERY_AUTH_KEY, JSON.stringify(next));
        return next;
      });
    }
  };

  const logout = () => {
    localStorage.removeItem(DELIVERY_AUTH_KEY);
    setPartner(null);
  };

  return (
    <AuthContext.Provider value={{ partner, isAuthenticated: Boolean(partner?.token), login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
