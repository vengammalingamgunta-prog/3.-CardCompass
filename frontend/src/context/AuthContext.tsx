import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, CreditCard } from '../types';
import { authAPI, userAPI } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  toggleSaveCard: (card: CreditCard) => Promise<void>;
  isCardSaved: (cardId: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('cardcompass_token'));
  const [loading, setLoading] = useState<boolean>(true);

  const startAutoSession = async () => {
    try {
      const { data } = await authAPI.autoSession();
      localStorage.setItem('cardcompass_token', data.token);
      setToken(data.token);
      setUser(data.user);
    } catch {
      localStorage.removeItem('cardcompass_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (!localStorage.getItem('cardcompass_token')) {
      await startAutoSession();
      return;
    }
    try {
      const { data } = await userAPI.getProfile();
      setUser(data.user);
      setLoading(false);
    } catch {
      await startAutoSession();
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const toggleSaveCard = async (card: CreditCard) => {
    if (!token) await startAutoSession();
    const { data } = await userAPI.toggleSaveCard(card._id);
    setUser((prev) => (prev ? { ...prev, savedCards: data.savedCards } : prev));
  };

  const isCardSaved = (cardId: string) => Boolean(user?.savedCards?.some((c) => c._id === cardId));

  return (
    <AuthContext.Provider value={{ user, token, loading, refreshProfile, toggleSaveCard, isCardSaved }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
