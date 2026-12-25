import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { cardsAPI } from '../services/api';
import { CreditCard } from '../types';
import { RecommendationCard } from '../components/RecommendationCard';
import { CardDetailModal } from '../components/CardDetailModal';
import { SlidersHorizontal, Info } from 'lucide-react';

export const RecommendationsPage: React.FC = () => {
  const { user, token } = useAuth();
  const { latestRecommendations } = useApp();
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [feePref, setFeePref] = useState(user?.preferences?.annualFeePreference || 'Below ₹1,000');
  const [categoryPref, setCategoryPref] = useState<string>(user?.preferences?.preferredCategories?.[0] || 'Travel');
  const [needsLounge, setNeedsLounge] = useState<boolean>(user?.preferences?.loungeAccessNeeded ?? true);
  const [detailCard, setDetailCard] = useState<CreditCard | null>(null);

  const fetchScoredCards = async () => {
    setLoading(true);
    try {
      const { data } = await cardsAPI.getRecommendations({ annualFeePreference: feePref, preferredCategories: [categoryPref], loungeAccessNeeded: needsLounge }, Boolean(token));
      setCards(data.recommendations || []);
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (latestRecommendations.length > 0) { setCards(latestRecommendations); setLoading(false); }
    else fetchScoredCards();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Personalized Credit Card Recommendations</h1>
          <p className="text-sm text-slate-500">Ranked from best match to alternatives based on your preferences.</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 grid gap-4 sm:grid-cols-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Annual Fee Range</label>
            <select value={feePref} onChange={(e) => setFeePref(e.target.value as any)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
              <option>Lifetime Free</option><option>Below ₹1,000</option><option>₹1,000–₹3,000</option><option>Above ₹3,000</option><option>Any</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Primary Category</label>
            <select value={categoryPref} onChange={(e) => setCategoryPref(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
              <option value="Travel">Travel</option><option value="Cashback">Cashback</option><option value="Shopping">Shopping</option>
              <option value="Dining">Dining</option><option value="Fuel">Fuel</option><option value="Rewards">Rewards</option><option value="Lifetime Free">Lifetime Free</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 py-2">
            <input type="checkbox" checked={needsLounge} onChange={(e) => setNeedsLounge(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
            Need Airport Lounge Access
          </label>
          <button onClick={fetchScoredCards} className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-900">
            <SlidersHorizontal className="h-4 w-4" /> Update Match Scores
          </button>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs text-indigo-900">
          <Info className="h-4 w-4 shrink-0 text-indigo-600 mt-0.5" />
          <span><strong>Scoring Transparency:</strong> Match score is calculated strictly from annual fee fit, category alignment, lounge access, and benefit preferences. It does <strong>not</strong> represent approval probability or guaranteed savings.</span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Scoring credit cards...</div>
        ) : (
          <div className="space-y-4">
            {cards.map((card, index) => <RecommendationCard key={card._id} card={card} rank={index + 1} onViewDetails={setDetailCard} />)}
          </div>
        )}
      </div>
      <CardDetailModal card={detailCard} onClose={() => setDetailCard(null)} />
    </DashboardLayout>
  );
};
