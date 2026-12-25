import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';

import { LandingPage } from './pages/LandingPage';
import { DashboardHomePage } from './pages/DashboardHomePage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { ExploreCategoriesPage } from './pages/ExploreCategoriesPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { CompareCardsPage } from './pages/CompareCardsPage';
import { SavedCardsPage } from './pages/SavedCardsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AICardFinderPage } from './pages/AICardFinderPage';
import { EligibilityPage } from './pages/EligibilityPage';
import { HostPanelPage } from './pages/HostPanelPage';
import { CardOfferPage } from './pages/CardOfferPage';

const AppRoutes: React.FC = () => {
  const { loading } = useAuth();
  const location = useLocation();

  if (loading && location.pathname !== '/') {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">Loading CardCompass Dashboard...</div>;
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/dashboard" element={<AIAssistantPage />} />
      <Route path="/assistant" element={<AIAssistantPage />} />
      <Route path="/overview" element={<DashboardHomePage />} />
      <Route path="/explore" element={<ExploreCategoriesPage />} />
      <Route path="/eligibility" element={<EligibilityPage />} />
      <Route path="/recommendations" element={<RecommendationsPage />} />
      <Route path="/compare" element={<CompareCardsPage />} />
      <Route path="/finder" element={<AICardFinderPage />} />
      <Route path="/saved" element={<SavedCardsPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/host" element={<HostPanelPage />} />
      <Route path="/apply/:slug" element={<CardOfferPage />} />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
}
