import { createContext, useContext, useEffect, useState } from 'react';
import { backendApi } from '../services/apiClient';
import { API_CONFIG } from '../services/apiConfig';

export const ROLES = [
  {
    id: 'SUPER_ADMIN',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    description: 'Manages the entire platform, pharmacy registrations, subscriptions and system settings.',
    email: 'superadmin@medipos.ai',
    name: 'Vikramaditya Rao',
    initials: 'VR',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    defaultRoute: '/',
    allowedRoutes: ['/', '/medicines', '/smart-receiving', '/inventory', '/billing', '/quickmed-orders', '/suppliers', '/ai-insights'],
  },
  {
    id: 'ADMIN',
    label: 'Admin (Pharmacy Owner)',
    shortLabel: 'Admin',
    description: 'Manages pharmacy operations, staff, sales, inventory and reports.',
    email: 'owner@medipos.ai',
    name: 'Dr. Arjun Nair',
    initials: 'AN',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    defaultRoute: '/',
    allowedRoutes: ['/', '/medicines', '/smart-receiving', '/inventory', '/billing', '/quickmed-orders', '/suppliers', '/ai-insights'],
  },
  {
    id: 'PHARMACIST',
    label: 'Pharmacist',
    shortLabel: 'Pharmacist',
    description: 'Handles prescriptions, medicine verification, medicine details and expiry monitoring.',
    email: 'pharmacist@medipos.ai',
    name: 'Dr. Meera Iyer',
    initials: 'MI',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    defaultRoute: '/medicines',
    allowedRoutes: ['/', '/medicines', '/inventory', '/billing', '/quickmed-orders', '/ai-insights'],
  },
  {
    id: 'CASHIER',
    label: 'Cashier / Billing Operator',
    shortLabel: 'Cashier',
    description: 'Generates bills, processes payments and manages customer transactions.',
    email: 'cashier@medipos.ai',
    name: 'Rohan Deshmukh',
    initials: 'RD',
    badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    defaultRoute: '/billing',
    allowedRoutes: ['/', '/billing', '/quickmed-orders', '/medicines'],
  },
  {
    id: 'INVENTORY_MANAGER',
    label: 'Inventory Manager',
    shortLabel: 'Inventory Mgr',
    description: 'Manages medicine stock, batches, expiry dates and low-stock alerts.',
    email: 'inventory@medipos.ai',
    name: 'Sneha Kulkarni',
    initials: 'SK',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    defaultRoute: '/inventory',
    allowedRoutes: ['/', '/inventory', '/medicines', '/smart-receiving', '/ai-insights'],
  },
  {
    id: 'PURCHASE_MANAGER',
    label: 'Purchase Manager',
    shortLabel: 'Purchase Mgr',
    description: 'Manages suppliers, purchase orders and incoming medicine stock.',
    email: 'purchase@medipos.ai',
    name: 'Karthik Menon',
    initials: 'KM',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
    defaultRoute: '/suppliers',
    allowedRoutes: ['/', '/suppliers', '/smart-receiving', '/inventory'],
  },
];

const AUTH_STORAGE_KEY = 'medipos_auth_user_v1';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (API_CONFIG.USE_REMOTE_API && !parsed?.token) {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      setUser(null);
    };
    window.addEventListener('medipos:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('medipos:unauthorized', handleUnauthorized);
  }, []);

  const login = async ({ email, password, roleId }) => {
    const roleMeta = ROLES.find((r) => r.id === roleId) || ROLES[1];
    let backendUser = null;

    if (API_CONFIG.USE_REMOTE_API) {
      if (!password) {
        throw new Error('Password is required to sign in to the MediPOS backend.');
      }
      const res = await backendApi.login({
        email: email?.trim() || roleMeta.email,
        password,
        role: roleMeta.id,
      });
      if (!res?.success || !res.data?.token) {
        throw new Error(res?.message || 'Backend authentication failed');
      }
      backendUser = res.data;
    }

    const authUser = {
      id: backendUser?.id || `usr-${roleMeta.id.toLowerCase()}`,
      name: backendUser?.fullName || roleMeta.name,
      initials: roleMeta.initials,
      email: backendUser?.email || email?.trim() || roleMeta.email,
      role: backendUser?.role || roleMeta.id,
      roleLabel: roleMeta.label,
      shortRole: roleMeta.shortLabel,
      roleDescription: roleMeta.description,
      badgeClass: roleMeta.badgeClass,
      defaultRoute: roleMeta.defaultRoute,
      allowedRoutes: roleMeta.allowedRoutes,
      token: backendUser?.token || null,
      loggedInAt: new Date().toISOString(),
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authUser));
    setUser(authUser);
    return authUser;
  };

  const logout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setUser(null);
  };

  const canAccess = (path) => {
    if (!user) return false;
    return user.allowedRoutes?.includes(path) ?? true;
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user), login, logout, canAccess }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
