import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { cardsAPI } from '../services/api';
import { CreditCard, CardCategory } from '../types';
import { CreditCardVisual } from '../components/CreditCardVisual';
import {
  Search, LayoutGrid, Award, GitCompare, Bookmark, User,
  Plane, Percent, Gift, ShoppingBag, Fuel, Sparkles, Utensils, BadgeCheck, ArrowRight,
} from 'lucide-react';

const FEATURE_BLOCKS = [
  { title: 'Card Finder', desc: 'Describe your lifestyle in plain words to find top matches.', path: '/finder', icon: Search, badge: 'Quick Match', accent: 'from-sky-600 to-blue-700' },
  { title: 'Explore Categories', desc: 'Browse all 8 credit card categories & issuer perks.', path: '/explore', icon: LayoutGrid, badge: '8 Categories', accent: 'from-indigo-600 to-purple-600' },
  { title: 'Recommendations', desc: 'View ranked cards with transparent match scores.', path: '/recommendations', icon: Award, badge: 'Ranked', accent: 'from-emerald-600 to-teal-600' },
  { title: 'Compare Cards', desc: 'Side-by-side table of fees, rewards, lounge & forex.', path: '/compare', icon: GitCompare, badge: 'Up to 4', accent: 'from-violet-600 to-indigo-700' },
  { title: 'Saved Cards', desc: 'Access your shortlisted cards anytime.', path: '/saved', icon: Bookmark, badge: 'Shortlist', accent: 'from-amber-600 to-orange-600' },
  { title: 'Profile & Prefs', desc: 'Set annual fee budget, travel & shopping habits.', path: '/profile', icon: User, badge: 'Settings', accent: 'from-slate-700 to-navy-900' },
];

const CATEGORIES: { name: CardCategory; desc: string; icon: React.ComponentType<any>; color: string }[] = [
  { name: 'Travel Credit Cards', desc: 'Flights, hotels & airport lounges', icon: Plane, color: 'bg-sky-50 text-sky-700 border-sky-200' },
  { name: 'Cashback Credit Cards', desc: 'Direct savings on daily spends', icon: Percent, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { name: 'Rewards Credit Cards', desc: 'Points & milestone redemptions', icon: Gift, color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { name: 'Shopping Credit Cards', desc: 'Amazon, Flipkart & retail offers', icon: ShoppingBag, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { name: 'Fuel Credit Cards', desc: 'Petrol savings & surcharge waiver', icon: Fuel, color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { name: 'Lifestyle Credit Cards', desc: 'Entertainment, movies & wellness', icon: Sparkles, color: 'bg-pink-50 text-pink-700 border-pink-200' },
  { name: 'Dining Credit Cards', desc: 'Restaurants, food delivery & groceries', icon: Utensils, color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { name: 'Lifetime Free Credit Cards', desc: 'Zero joining & zero annual fee', icon: BadgeCheck, color: 'bg-teal-50 text-teal-700 border-teal-200' },
];

export const DashboardHomePage: React.FC = () => {
  const { user } = useAuth();
  const { compareList } = useApp();
  const navigate = useNavigate();
  const [featuredCards, setFeaturedCards] = useState<CreditCard[]>([]);

  useEffect(() => {
    cardsAPI.getAll().then((res) => setFeaturedCards((res.data.cards || []).slice(0, 3))).catch(() => {});
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="rounded-3xl bg-gradient-to-br from-navy-900 via-blue-900 to-indigo-900 p-6 sm:p-8 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-300">CardCompass Dashboard</p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold">
                Welcome back, {user?.fullName?.split(' ')[0] || 'Member'} 👋
              </h1>
              <p className="mt-2 text-sm text-blue-100 max-w-xl">
                Choose a tool below or pick any credit card category to discover, compare, and save the best card for your lifestyle.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-center">
              <div className="rounded-2xl bg-white/10 px-5 py-3 backdrop-blur-sm">
                <p className="text-xl font-extrabold">{user?.savedCards?.length || 0}</p>
                <p className="text-[11px] text-blue-200">Saved Cards</p>
              </div>
              <div className="rounded-2xl bg-white/10 px-5 py-3 backdrop-blur-sm">
                <p className="text-xl font-extrabold">{compareList.length}</p>
                <p className="text-[11px] text-blue-200">In Compare</p>
              </div>
            </div>
          </div>
        </div>

        {/* Clean 3x2 Feature Blocks Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-navy-900">Quick Tools & Pages</h2>
            <span className="text-xs font-medium text-slate-500">Click any block to open</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_BLOCKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-300 hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${item.accent} text-white shadow-sm`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">{item.badge}</span>
                    </div>
                    <h3 className="text-base font-bold text-navy-900 group-hover:text-blue-700 transition">{item.title}</h3>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                    Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* All 8 Credit Card Categories */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-navy-900">Credit Card Categories</h2>
              <p className="text-xs text-slate-500">Explore verified cards tailored to each spending category</p>
            </div>
            <Link to="/explore" className="text-xs font-semibold text-blue-600 hover:underline">View All Cards →</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.name}
                  onClick={() => navigate(`/explore?category=${encodeURIComponent(cat.name)}`)}
                  className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-blue-300 hover:shadow-md transition"
                >
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${cat.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-navy-900">{cat.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{cat.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {featuredCards.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-navy-900">Popular Credit Cards</h2>
              <Link to="/recommendations" className="text-xs font-semibold text-blue-600 hover:underline">See Match Scores →</Link>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {featuredCards.map((card) => (
                <div key={card._id} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                  <CreditCardVisual card={card} compact />
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="font-semibold text-slate-600">Annual Fee: <strong className="text-navy-900">{card.annualFee}</strong></span>
                    <button onClick={() => navigate(`/explore?category=${encodeURIComponent(card.categories[0])}`)} className="font-bold text-blue-600 hover:underline">
                      Explore →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </DashboardLayout>
  );
};
