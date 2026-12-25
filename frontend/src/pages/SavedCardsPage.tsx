import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { CreditCard } from '../types';
import { RecommendationCard } from '../components/RecommendationCard';
import { CardDetailModal } from '../components/CardDetailModal';
import { Bookmark, GitCompare } from 'lucide-react';

export const SavedCardsPage: React.FC = () => {
  const { user } = useAuth();
  const { setCompareCards } = useApp();
  const navigate = useNavigate();
  const [detailCard, setDetailCard] = useState<CreditCard | null>(null);
  const savedCards = user?.savedCards || [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Saved Credit Cards</h1>
            <p className="text-sm text-slate-500">Review, manage, and compare your shortlisted credit cards.</p>
          </div>
          {savedCards.length >= 2 && (
            <button onClick={() => { setCompareCards(savedCards.slice(0, 4)); navigate('/compare'); }} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900">
              <GitCompare className="h-4 w-4" /> Compare Saved Cards ({Math.min(4, savedCards.length)})
            </button>
          )}
        </div>

        {savedCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
            <Bookmark className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="text-lg font-bold text-navy-900">No Saved Credit Cards Yet</h2>
            <p className="text-sm text-slate-500">Explore categories or use the AI Assistant to bookmark cards you like.</p>
            <button onClick={() => navigate('/explore')} className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white">Explore Credit Cards</button>
          </div>
        ) : (
          <div className="space-y-4">
            {savedCards.map((card) => <RecommendationCard key={card._id} card={card} onViewDetails={setDetailCard} />)}
          </div>
        )}
      </div>
      <CardDetailModal card={detailCard} onClose={() => setDetailCard(null)} />
    </DashboardLayout>
  );
};
