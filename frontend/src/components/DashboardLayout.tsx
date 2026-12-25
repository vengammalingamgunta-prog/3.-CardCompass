import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bot, Compass, GitCompare, Bookmark, User, Award, Menu, X,
  ShieldCheck, LayoutGrid, Home, Search, MessageSquare, ChevronRight, Sliders, CheckCircle2, Lock, ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { aiAPI } from '../services/api';
import { Conversation } from '../types';

const navItems = [
  { path: '/dashboard', label: 'AI Assistant', icon: Bot },
  { path: '/overview', label: 'Categories & Tools', icon: Home },
  { path: '/eligibility', label: 'Eligibility Checker', icon: CheckCircle2 },
  { path: '/finder', label: 'Card Finder', icon: Search },
  { path: '/explore', label: 'Explore Categories', icon: LayoutGrid },
  { path: '/recommendations', label: 'Recommendations', icon: Award },
  { path: '/compare', label: 'Compare Cards', icon: GitCompare },
  { path: '/saved', label: 'Saved Cards', icon: Bookmark },
  { path: '/profile', label: 'Profile & Prefs', icon: User },
];

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const { compareList } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [recentChats, setRecentChats] = useState<Conversation[]>([]);

  const handleBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/dashboard');
  };

  useEffect(() => {
    if (drawerOpen && token) {
      aiAPI.getHistory().then((res) => setRecentChats((res.data.conversations || []).slice(0, 12))).catch(() => {});
    }
  }, [drawerOpen, token]);

  const initials = (user?.fullName || 'CC')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open Menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-navy-900 hover:bg-slate-100 transition shadow-sm"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button onClick={handleBack} className='inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-100 transition shadow-sm'><ArrowLeft className='h-3.5 w-3.5' /> Back</button>

            <Link to="/dashboard" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-navy-900 to-blue-700 text-white">
                <Compass className="h-4 w-4" />
              </div>
              <span className="text-base font-extrabold text-navy-900">CardCompass</span>
            </Link>
          </div>

          <button
            onClick={() => setDrawerOpen(true)}
            title="Open Menu & Profile"
            className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-navy-900 hover:bg-slate-100 transition"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-navy-900 to-blue-700 text-[11px] font-bold text-white">
              {initials}
            </span>
            <span className="hidden sm:inline pr-1">{user?.fullName?.split(' ')[0] || 'Menu'}</span>
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />

          <aside className="relative z-10 flex w-80 max-w-[85vw] flex-col bg-navy-900 text-slate-200 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-base font-bold text-white leading-none">CardCompass</p>
                  <p className="text-[11px] text-blue-300 mt-0.5">Credit Card Guide</p>
                </div>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            {user && (
              <div className="m-4 rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 text-sm font-bold text-white">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{user.fullName}</p>
                    <p className="text-xs text-slate-400 truncate">{user.email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <span className="rounded-full bg-blue-500/20 px-2.5 py-0.5 font-semibold text-blue-200">
                    Fee: {user.preferences?.annualFeePreference || 'Any'}
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-200">
                    Saved: {user.savedCards?.length || 0}
                  </span>
                  <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 font-semibold text-indigo-200">
                    Compare: {compareList.length}
                  </span>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 transition"
                >
                  <span className="inline-flex items-center gap-1.5"><Sliders className="h-3.5 w-3.5" /> Edit Preferences</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            <div className="px-3 space-y-1">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Pages</p>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  location.pathname === item.path ||
                  (item.path === '/dashboard' && location.pathname === '/assistant');
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      active ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3"><Icon className="h-4 w-4" />{item.label}</span>
                    {item.path === '/compare' && compareList.length > 0 && (
                      <span className="rounded-full bg-blue-400/25 px-2 py-0.5 text-xs font-bold text-blue-200">{compareList.length}</span>
                    )}
                    {item.path === '/saved' && (user?.savedCards?.length || 0) > 0 && (
                      <span className="rounded-full bg-emerald-400/25 px-2 py-0.5 text-xs font-bold text-emerald-200">{user?.savedCards?.length}</span>
                    )}
                  </Link>
                );
              })}

              <Link
                to="/host"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  location.pathname === '/host' ? 'bg-amber-600 text-white' : 'text-amber-300 hover:bg-white/10'
                }`}
              >
                <Lock className="h-4 w-4" /> Host Cashback Panel
              </Link>
            </div>

            <div className="mt-5 px-4">
              <p className="pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Recent Chat History</p>
              <div className="space-y-1.5">
                {recentChats.length === 0 ? (
                  <p className="text-xs text-slate-400">No recent conversations yet.</p>
                ) : (
                  recentChats.map((c) => (
                    <button
                      key={c._id}
                      onClick={() => {
                        setDrawerOpen(false);
                        navigate(`/dashboard?conv=${c._id}`);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/10 transition"
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 text-blue-300" />
                      <span className="truncate">{c.title}</span>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="mt-auto p-4 border-t border-white/10">
              <div className="rounded-xl bg-white/5 p-3 text-[11px] text-slate-300 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Credit cards only. Never share card numbers, CVV, PIN, or OTP.</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto flex flex-col">{children}</main>
    </div>
  );
};
