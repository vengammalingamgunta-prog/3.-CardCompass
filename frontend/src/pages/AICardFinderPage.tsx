import React, { useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useApp } from '../context/AppContext';
import { aiAPI } from '../services/api';
import { CreditCard, ResearchMetadata } from '../types';
import { RecommendationCard } from '../components/RecommendationCard';
import { CardDetailModal } from '../components/CardDetailModal';
import { Compass, Search, Loader2, CheckCircle2 } from 'lucide-react';

const EXAMPLE_QUERIES = [
  'Best credit card for frequent travellers',
  'Best lifetime-free credit card',
  'Best credit card for online shopping',
  'Best cashback credit card',
  'Best credit card for airport lounge access',
  'Best credit card for fuel expenses',
  'Best credit card with low annual fees',
];

export const AICardFinderPage: React.FC = () => {
  const { setLatestRecommendations } = useApp();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [followUpOptions, setFollowUpOptions] = useState<string[]>([]);
  const [extractedPrefs, setExtractedPrefs] = useState<Record<string, unknown>>({});
  const [recommendations, setRecommendations] = useState<CreditCard[]>([]);
  const [metadata, setMetadata] = useState<ResearchMetadata | null>(null);
  const [error, setError] = useState('');
  const [detailCard, setDetailCard] = useState<CreditCard | null>(null);

  const runFinder = async (customQuery?: string, followUpFee?: string) => {
    const q = (customQuery ?? query).trim();
    if (!q) return;
    setLoading(true); setError('');
    try {
      const mergedQuery = followUpFee ? `${q} (Preferred annual fee: ${followUpFee})` : q;
      const { data } = await aiAPI.finder(mergedQuery, extractedPrefs);
      setReplyText(data.replyText);
      setFollowUpOptions(data.followUpOptions || []);
      setExtractedPrefs(data.extractedPreferences || {});
      setRecommendations(data.recommendations || []);
      setMetadata(data.researchMetadata || null);
      if (data.recommendations?.length) setLatestRecommendations(data.recommendations);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to run card finder.');
    } finally { setLoading(false); }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="rounded-3xl bg-gradient-to-br from-navy-900 via-blue-900 to-indigo-900 p-6 sm:p-8 text-white shadow-md">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200 mb-3">
            <Compass className="h-3.5 w-3.5" /> CardCompass Card Finder
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Describe Your Ideal Credit Card</h1>
          <p className="mt-1 text-sm text-blue-100 max-w-2xl">
            Tell CardCompass what matters most—travel, lounge access, online cashback, fuel, dining, or lifetime free—and we will rank your top matching cards.
          </p>

          <form onSubmit={(e) => { e.preventDefault(); runFinder(); }} className="mt-5 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g., Best credit card for frequent travellers with lounge access under ₹3,000..." className="w-full rounded-xl bg-white pl-10 pr-4 py-3 text-sm text-navy-900 focus:outline-none" />
            </div>
            <button type="submit" disabled={loading || !query.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 hover:bg-blue-400 px-6 py-3 text-sm font-bold text-white transition disabled:opacity-50">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Find My Card
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {EXAMPLE_QUERIES.map((ex) => (
              <button key={ex} onClick={() => { setQuery(ex); runFinder(ex); }} className="rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-xs font-medium text-blue-100 transition">{ex}</button>
            ))}
          </div>
        </div>

        {error && <div className="rounded-xl bg-rose-50 p-4 text-sm font-medium text-rose-700">{error}</div>}

        {metadata && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-800">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4" /> Verified Credit Card Matches Ready
            </span>
            <span>Information Checked: {metadata.checkedDate}</span>
          </div>
        )}

        {replyText && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">{replyText}</p>
            {followUpOptions.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {followUpOptions.map((opt) => (
                  <button key={opt} onClick={() => runFinder(query, opt)} className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100">{opt}</button>
                ))}
              </div>
            )}
          </div>
        )}

        {recommendations.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-navy-900">Top Matching Credit Cards</h2>
            {recommendations.map((card, i) => <RecommendationCard key={card._id} card={card} rank={i + 1} onViewDetails={setDetailCard} />)}
          </div>
        )}
      </div>
      <CardDetailModal card={detailCard} onClose={() => setDetailCard(null)} />
    </DashboardLayout>
  );
};
