import React, { createContext, useContext, useState, useEffect } from 'react';
import { CreditCard } from '../types';
import { useAuth } from './AuthContext';
import { userAPI } from '../services/api';

interface AppContextType {
  compareList: CreditCard[];
  addToCompare: (card: CreditCard) => void;
  removeFromCompare: (cardId: string) => void;
  setCompareCards: (cards: CreditCard[]) => void;
  clearCompare: () => void;
  latestRecommendations: CreditCard[];
  setLatestRecommendations: (cards: CreditCard[]) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const [compareList, setCompareList] = useState<CreditCard[]>([]);
  const [latestRecommendations, setLatestRecommendations] = useState<CreditCard[]>([]);

  // Restore saved comparison list from MongoDB whenever user signs in or reloads
  useEffect(() => {
    if (user?.compareCards) {
      setCompareList(user.compareCards);
    } else if (!user) {
      setCompareList([]);
    }
  }, [user?.id]);

  const syncCompareToDB = (nextList: CreditCard[]) => {
    if (!token) return;
    userAPI.updateCompareCards(nextList.map((c) => c._id)).catch(() => {});
  };

  const addToCompare = (card: CreditCard) => {
    setCompareList((prev) => {
      if (prev.some((c) => c._id === card._id)) return prev;
      const next = prev.length >= 4 ? [...prev.slice(1), card] : [...prev, card];
      syncCompareToDB(next);
      return next;
    });
  };

  const removeFromCompare = (cardId: string) => {
    setCompareList((prev) => {
      const next = prev.filter((c) => c._id !== cardId);
      syncCompareToDB(next);
      return next;
    });
  };

  const setCompareCards = (cards: CreditCard[]) => {
    const next = cards.slice(0, 4);
    setCompareList(next);
    syncCompareToDB(next);
  };

  const clearCompare = () => {
    setCompareList([]);
    syncCompareToDB([]);
  };

  return (
    <AppContext.Provider value={{ compareList, addToCompare, removeFromCompare, setCompareCards, clearCompare, latestRecommendations, setLatestRecommendations }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
