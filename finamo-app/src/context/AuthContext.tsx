import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, registerUnauthorizedHandler } from '../api/client';
import { clearStoredToken, getStoredToken, setStoredToken } from '../api/storage';
import type { AppMeta, UserProfile } from '../api/types';
import { currentMonthKey } from '../theme/format';

export const DEFAULT_META: AppMeta = {
  categories: [
    'Food & Dining',
    'Housing & Utilities',
    'Transport',
    'Subscriptions',
    'Shopping',
    'Healthcare',
    'Education & Skills',
    'Investments & SIP',
    'Debt & EMI',
    'Other',
  ],
  ebi_buckets: ['Expense', 'Budget', 'Invest'],
  payment_methods: ['UPI', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Cash', 'Auto-Debit'],
  asset_categories: [
    'Emergency Reserve',
    'Index & Equity Portfolio',
    'Fixed Deposit / Debt',
    'Real Estate / Property',
    'Skill & Business Capital',
    'Cash & Bank Balance',
  ],
  liability_categories: [
    'Credit Card Carryover',
    'Home / Personal EMI',
    'Overdue Utility Bills',
    'Recurring Subscriptions',
    'Education / Vehicle Loan',
    'Other Liability',
  ],
  currencies: ['₹', '$', '€', '£', '¥'],
  current_month: currentMonthKey(),
  oauth_enabled: { google: false, github: false },
};

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  meta: AppMeta;
  isBootstrapping: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (name: string, email: string, password: string, ebiFocus: string) => Promise<UserProfile>;
  setUser: (u: UserProfile) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [meta, setMeta] = useState<AppMeta>(DEFAULT_META);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const signOut = useCallback(async () => {
    await clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      void signOut();
    });
    return () => registerUnauthorizedHandler(null);
  }, [signOut]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await getStoredToken();
        if (stored) {
          const res = await api.me(stored);
          if (!active) return;
          setToken(stored);
          setUser(res.user);
          setMeta(res.meta);
        } else {
          const publicMeta = await api.getMeta().catch(() => DEFAULT_META);
          if (!active) return;
          setMeta(publicMeta);
        }
      } catch {
        await clearStoredToken();
      } finally {
        if (active) setIsBootstrapping(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    await setStoredToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    setMeta(res.meta);
    return res.user;
  }, []);

  const signUp = useCallback(
    async (name: string, email: string, password: string, ebiFocus: string) => {
      const res = await api.register(name, email, password, ebiFocus);
      await setStoredToken(res.access_token);
      setToken(res.access_token);
      setUser(res.user);
      setMeta(res.meta);
      return res.user;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        meta,
        isBootstrapping,
        signIn,
        signUp,
        setUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
