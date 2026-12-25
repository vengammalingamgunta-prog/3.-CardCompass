import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { cardsAPI } from '../services/api';
import { CreditCard } from '../types';
import { GitCompare, Sparkles, X } from 'lucide-react';

export const CompareCardsPage: React.FC = () => {
  const { compareList, addToCompare, removeFromCompare, clearCompare } = useApp();
  const { user } = useAuth();
  const [allCards, setAllCards] = useState<CreditCard[]>([]);
  const [comparedResults, setComparedResults] = useState<CreditCard[]>([]);
  const [summary, setSummary] = useState('');
  const [bestMatchId, setBestMatchId] = useState<string | null>(null);

  useEffect(() => { cardsAPI.getAll().then((res) => setAllCards(res.data.cards || [])); }, []);

  useEffect(() => {
    if (compareList.length >= 2) {
      cardsAPI.compare(compareList.map((c) => c._id), user?.preferences || {}).then((res) => {
        setComparedResults(res.data.cards);
        setSummary(res.data.comparisonSummary);
        setBestMatchId(res.data.bestMatchId);
      });
    } else {
      setComparedResults(compareList); setSummary(''); setBestMatchId(null);
    }
  }, [compareList]);

  const rows: { label: string; key: keyof CreditCard }[] = [
    { label: 'Bank Name', key: 'bankName' }, { label: 'Card Name', key: 'cardName' },
    { label: 'Joining Fee', key: 'joiningFee' }, { label: 'Annual Fee', key: 'annualFee' },
    { label: 'Reward Points', key: 'rewardPoints' }, { label: 'Cashback', key: 'cashback' },
    { label: 'Airport Lounge Access', key: 'airportLoungeAccess' }, { label: 'Fuel Surcharge Waiver', key: 'fuelSurchargeWaiver' },
    { label: 'Shopping Offers', key: 'shoppingOffers' }, { label: 'Travel Benefits', key: 'travelBenefits' },
    { label: 'Forex Markup', key: 'forexMarkup' }, { label: 'Eligibility Requirements', key: 'eligibility' },
  ];
  const displayCards = comparedResults.length > 0 ? comparedResults : compareList;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Credit Card Comparison</h1>
            <p className="text-sm text-slate-500">Select 2 to 4 credit cards to compare fees, rewards, and eligibility side by side.</p>
          </div>
          {compareList.length > 0 && <button onClick={clearCompare} className="text-xs font-semibold text-rose-600 hover:underline">Clear Selection</button>}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <label className="block text-xs font-semibold text-slate-600 mb-2">Add a Credit Card to Compare</label>
          <select value="" onChange={(e) => { const found = allCards.find((c) => c._id === e.target.value); if (found) addToCompare(found); }} className="w-full sm:w-96 rounded-xl border border-slate-300 px-3 py-2 text-sm">
            <option value="">-- Choose a credit card --</option>
            {allCards.map((c) => <option key={c._id} value={c._id}>{c.bankName} — {c.cardName} ({c.annualFee})</option>)}
          </select>
        </div>

        {summary && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
            <div className="text-sm text-navy-900"><p className="font-bold text-indigo-800">Comparison Verdict</p><p className="mt-0.5">{summary}</p></div>
          </div>
        )}

        {displayCards.length < 2 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <GitCompare className="mx-auto h-10 w-10 text-slate-300 mb-3" />
            <p className="text-sm font-medium text-slate-600">Select at least <strong>2 credit cards</strong> above (or click “Compare” on any card) to view the comparison table.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-navy-900 text-white">
                <tr>
                  <th className="p-4 font-semibold w-52">Comparison Field</th>
                  {displayCards.map((card) => (
                    <th key={card._id} className="p-4 font-semibold">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs text-indigo-300 block">{card.bankName}</span>
                          <span>{card.cardName}</span>
                          {bestMatchId === card._id && <span className="mt-1 inline-block rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">BEST MATCH ({card.matchScore}%)</span>}
                        </div>
                        <button onClick={() => removeFromCompare(card._id)} className="text-slate-400 hover:text-white"><X className="h-4 w-4" /></button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const values = displayCards.map((c) => String(c[row.key] || 'Not verified'));
                  const allSame = new Set(values).size === 1;
                  return (
                    <tr key={row.label} className={!allSame ? 'bg-indigo-50/20' : ''}>
                      <td className="p-4 font-semibold text-slate-700 align-top">
                        {row.label}{!allSame && <span className="ml-1.5 text-[10px] text-indigo-600 font-bold">DIFF</span>}
                      </td>
                      {displayCards.map((card) => <td key={card._id} className="p-4 text-slate-700 align-top">{String(card[row.key] || 'Not verified')}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
