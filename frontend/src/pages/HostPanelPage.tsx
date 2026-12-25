import React, { useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardsAPI } from '../services/api';
import { CreditCard, CardApplication } from '../types';
import {
  Lock, Save, CheckCircle2, IndianRupee, TrendingUp, ShoppingBag, Clock, Plus, Gift,
} from 'lucide-react';

export const HostPanelPage: React.FC = () => {
  const [pin, setPin] = useState(sessionStorage.getItem('cardcompass_host_pin') || '');
  const [unlocked, setUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<'purchases' | 'links'>('purchases');
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [applications, setApplications] = useState<CardApplication[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState('');

  // Manual purchase form
  const [manualCardId, setManualCardId] = useState('');
  const [manualLabel, setManualLabel] = useState('ProfitShare Confirmed Order');
  const [manualStatus, setManualStatus] = useState<'Pending' | 'Purchased'>('Purchased');

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await cardsAPI.hostVerify(pin);
      sessionStorage.setItem('cardcompass_host_pin', pin);
      setCards(data.cards || []);
      setApplications(data.applications || []);
      if (data.cards?.length) setManualCardId(data.cards[0]._id);
      setUnlocked(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid Host PIN.');
    } finally {
      setLoading(false);
    }
  };

  const updateLocalField = (cardId: string, field: 'totalCommission' | 'userCashbackAmount' | 'affiliateUrl', value: string) => {
    setCards((prev) =>
      prev.map((c) => {
        if (c._id !== cardId) return c;
        if (field === 'affiliateUrl') return { ...c, affiliateUrl: value };
        return { ...c, [field]: Math.max(0, Number(value) || 0) };
      })
    );
  };

  const handleSaveCard = async (card: CreditCard) => {
    setSavingId(card._id);
    setSavedBanner('');
    setError('');
    try {
      const { data } = await cardsAPI.hostUpdateCard(
        card._id,
        {
          totalCommission: card.totalCommission ?? 0,
          userCashbackAmount: card.userCashbackAmount ?? 0,
          affiliateUrl: card.affiliateUrl || '',
        },
        pin
      );
      setCards((prev) => prev.map((c) => (c._id === card._id ? data.card : c)));
      setSavedBanner(`Updated ProfitShare link & cashback for ${card.cardName}!`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update card.');
    } finally {
      setSavingId(null);
    }
  };

  const handleStatusChange = async (appId: string, status: 'Pending' | 'Purchased' | 'Rejected') => {
    setError('');
    setSavedBanner('');
    try {
      const { data } = await cardsAPI.hostUpdateApplicationStatus(appId, status, pin);
      setApplications((prev) => prev.map((a) => (a._id === appId ? data.application : a)));
      setSavedBanner(`Status updated to ${status}.`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleAddManualPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCardId) return;
    setError('');
    setSavedBanner('');
    try {
      const { data } = await cardsAPI.hostAddManualPurchase(
        { cardId: manualCardId, applicantLabel: manualLabel, status: manualStatus },
        pin
      );
      setApplications((prev) => [data.application, ...prev]);
      setSavedBanner(`Added ${manualStatus} record for ${data.application.cardName}.`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not add record.');
    }
  };

  // Real aggregated analytics
  const purchasedApps = applications.filter((a) => a.status === 'Purchased');
  const pendingApps = applications.filter((a) => a.status === 'Pending');
  const confirmedHostProfit = purchasedApps.reduce((sum, a) => sum + (a.hostProfit || 0), 0);
  const confirmedUserCashback = purchasedApps.reduce((sum, a) => sum + (a.userCashbackAmount || 0), 0);
  const pendingHostProfit = pendingApps.reduce((sum, a) => sum + (a.hostProfit || 0), 0);

  if (!unlocked) {
    return (
      <DashboardLayout>
        <div className="mx-auto mt-10 w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-white">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-navy-900">Host ProfitShare Panel</h1>
          <p className="mt-1 text-xs text-slate-500">
            Track cards purchased, host profit, status, and manage ProfitShare Get Links & user cashback. (Default PIN: <strong>1234</strong>)
          </p>

          {error && <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">{error}</div>}

          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter Host PIN (1234)"
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-sm tracking-widest focus:border-blue-500 focus:outline-none"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-navy-900 to-blue-700 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition"
            >
              {loading ? 'Unlocking...' : 'Open Host Panel'}
            </button>
          </form>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">Host ProfitShare Dashboard</h1>
            <p className="text-xs text-slate-500">
              Monitor purchased credit cards, application status, host profit, and edit ProfitShare Get Links & user cashback.
            </p>
          </div>
          <div className="flex rounded-2xl bg-slate-200/70 p-1">
            <button
              onClick={() => setActiveTab('purchases')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === 'purchases' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Purchases & Status ({applications.length})
            </button>
            <button
              onClick={() => setActiveTab('links')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === 'links' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              ProfitShare Links & Cashback ({cards.length})
            </button>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><ShoppingBag className="h-5 w-5" /></div>
            <div>
              <p className="text-xs text-slate-500">Cards Purchased</p>
              <p className="text-2xl font-extrabold text-emerald-700">{purchasedApps.length}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><TrendingUp className="h-5 w-5" /></div>
            <div>
              <p className="text-xs text-slate-500">Confirmed Host Profit</p>
              <p className="text-2xl font-extrabold text-indigo-700">₹{confirmedHostProfit.toLocaleString('en-IN')}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Clock className="h-5 w-5" /></div>
            <div>
              <p className="text-xs text-slate-500">Pending ({pendingApps.length})</p>
              <p className="text-2xl font-extrabold text-amber-700">₹{pendingHostProfit.toLocaleString('en-IN')}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Gift className="h-5 w-5" /></div>
            <div>
              <p className="text-xs text-slate-500">User Cashback Paid</p>
              <p className="text-2xl font-extrabold text-blue-700">₹{confirmedUserCashback.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>

        {savedBanner && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" /> {savedBanner}
          </div>
        )}
        {error && <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">{error}</div>}

        {activeTab === 'purchases' ? (
          <div className="space-y-5">
            {/* Quick Manual Purchase Entry */}
            <form onSubmit={handleAddManualPurchase} className="rounded-2xl border border-slate-200 bg-white p-4 grid gap-3 sm:grid-cols-4 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Credit Card</label>
                <select
                  value={manualCardId}
                  onChange={(e) => setManualCardId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  {cards.map((c) => (
                    <option key={c._id} value={c._id}>{c.cardName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Customer / Reference</label>
                <input
                  type="text"
                  value={manualLabel}
                  onChange={(e) => setManualLabel(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Status</label>
                <select
                  value={manualStatus}
                  onChange={(e) => setManualStatus(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="Purchased">Purchased</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
              >
                <Plus className="h-3.5 w-3.5" /> Add Record
              </button>
            </form>

            {/* Purchases & Status Table */}
            {applications.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No card clicks or purchases recorded yet. Clicking <strong>Apply Now</strong> on any card automatically records it here as <strong>Pending</strong>.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                    <tr>
                      <th className="p-3.5">Credit Card</th>
                      <th className="p-3.5">Reference & Date</th>
                      <th className="p-3.5">ProfitShare Total</th>
                      <th className="p-3.5">User Cashback</th>
                      <th className="p-3.5">Host Profit</th>
                      <th className="p-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {applications.map((app) => (
                      <tr key={app._id} className="hover:bg-slate-50/70">
                        <td className="p-3.5">
                          <p className="font-bold text-navy-900">{app.cardName}</p>
                          <p className="text-[11px] text-slate-500">{app.bankName} • {app.affiliateNetwork}</p>
                        </td>
                        <td className="p-3.5 text-slate-600">
                          <p className="font-medium">{app.applicantLabel}</p>
                          <p className="text-[11px] text-slate-400">{new Date(app.createdAt).toLocaleString()}</p>
                        </td>
                        <td className="p-3.5 font-semibold text-slate-700">₹{app.totalCommission}</td>
                        <td className="p-3.5 font-semibold text-blue-700">₹{app.userCashbackAmount}</td>
                        <td className="p-3.5 font-extrabold text-emerald-700">₹{app.hostProfit}</td>
                        <td className="p-3.5">
                          <select
                            value={app.status}
                            onChange={(e) => handleStatusChange(app._id, e.target.value as any)}
                            className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold focus:outline-none ${
                              app.status === 'Purchased'
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : app.status === 'Rejected'
                                ? 'border-rose-300 bg-rose-50 text-rose-700'
                                : 'border-amber-300 bg-amber-50 text-amber-800'
                            }`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Purchased">Purchased</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900 flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-blue-600 shrink-0" />
              <span>Paste your <strong>ProfitShare Get Link URL</strong> for each card below and set your preferred User Cashback &amp; Host Profit split.</span>
            </div>
            {cards.map((card) => {
              const total = card.totalCommission ?? 0;
              const userCut = card.userCashbackAmount ?? 0;
              const hostProfit = total - userCut;
              return (
                <div key={card._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="grid gap-4 lg:grid-cols-12 items-end">
                    <div className="lg:col-span-3">
                      <p className="text-[11px] font-bold uppercase text-blue-600">{card.bankName}</p>
                      <p className="text-sm font-bold text-navy-900">{card.cardName}</p>
                    </div>
                    <div className="lg:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">ProfitShare Total (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={total}
                        onChange={(e) => updateLocalField(card._id, 'totalCommission', e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">User Cashback (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={userCut}
                        onChange={(e) => updateLocalField(card._id, 'userCashbackAmount', e.target.value)}
                        className="w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3 py-2 text-xs font-bold text-emerald-800"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Host Profit (₹)</label>
                      <div className={`rounded-xl px-3 py-2 text-xs font-extrabold border ${hostProfit >= 0 ? 'bg-indigo-50 text-indigo-800 border-indigo-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                        ₹{hostProfit}
                      </div>
                    </div>
                    <div className="lg:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">ProfitShare Get Link URL</label>
                      <input
                        type="text"
                        value={card.affiliateUrl || ''}
                        onChange={(e) => updateLocalField(card._id, 'affiliateUrl', e.target.value)}
                        placeholder="Paste ProfitShare URL..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="lg:col-span-1">
                      <button
                        onClick={() => handleSaveCard(card)}
                        disabled={savingId === card._id}
                        className="w-full inline-flex items-center justify-center gap-1 rounded-xl bg-navy-900 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition"
                      >
                        <Save className="h-3.5 w-3.5" /> {savingId === card._id ? '...' : 'Save'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
