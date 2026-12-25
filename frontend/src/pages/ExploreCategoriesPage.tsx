import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardsAPI } from '../services/api';
import { CreditCard, CardCategory } from '../types';
import { RecommendationCard } from '../components/RecommendationCard';
import { CardDetailModal } from '../components/CardDetailModal';
import { Plane, Percent, Gift, ShoppingBag, Fuel, Sparkles, Utensils, BadgeCheck, Search } from 'lucide-react';

const CATEGORIES: { name: CardCategory; icon: React.ComponentType<any>; color: string }[] = [
  { name: 'Travel Credit Cards', icon: Plane, color: 'bg-sky-50 text-sky-700 border-sky-200' },
  { name: 'Cashback Credit Cards', icon: Percent, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { name: 'Rewards Credit Cards', icon: Gift, color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { name: 'Shopping Credit Cards', icon: ShoppingBag, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { name: 'Fuel Credit Cards', icon: Fuel, color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { name: 'Lifestyle Credit Cards', icon: Sparkles, color: 'bg-pink-50 text-pink-700 border-pink-200' },
  { name: 'Dining Credit Cards', icon: Utensils, color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { name: 'Lifetime Free Credit Cards', icon: BadgeCheck, color: 'bg-teal-50 text-teal-700 border-teal-200' },
];

export const ExploreCategoriesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [search, setSearch] = useState('');
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailCard, setDetailCard] = useState<CreditCard | null>(null);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) setSelectedCategory(paramCat);
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    cardsAPI.getAll({ category: selectedCategory, search }).then((res) => setCards(res.data.cards || [])).finally(() => setLoading(false));
  }, [selectedCategory, search]);

  const handleCategorySelect = (name: string) => {
    const next = selectedCategory === name ? 'All' : name;
    setSelectedCategory(next);
    if (next === 'All') setSearchParams({});
    else setSearchParams({ category: next });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Explore Credit Card Categories</h1>
            <p className="text-sm text-slate-500">Browse verified credit cards across 8 core spending categories.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search bank, card, or benefit..." className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-blue-500 focus:outline-none" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = selectedCategory === cat.name;
            return (
              <button key={cat.name} onClick={() => handleCategorySelect(cat.name)} className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${active ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-200' : 'border-slate-200 bg-white hover:border-blue-300'}`}>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${cat.color}`}><Icon className="h-5 w-5" /></div>
                <span className="text-xs sm:text-sm font-semibold text-navy-900 leading-tight">{cat.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-slate-700">Showing {cards.length} credit card{cards.length === 1 ? '' : 's'}{selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}</span>
          {selectedCategory !== 'All' && <button onClick={() => handleCategorySelect(selectedCategory)} className="text-xs font-semibold text-blue-600 hover:underline">Show All Categories</button>}
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading credit cards...</div>
        ) : cards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No credit cards matched your filter.</div>
        ) : (
          <div className="space-y-4">
            {cards.map((card) => <RecommendationCard key={card._id} card={card} onViewDetails={setDetailCard} />)}
          </div>
        )}
      </div>
      <CardDetailModal card={detailCard} onClose={() => setDetailCard(null)} />
    </DashboardLayout>
  );
};
