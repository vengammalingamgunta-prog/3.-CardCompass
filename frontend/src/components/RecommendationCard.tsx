import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard } from '../types';
import { CreditCardVisual } from './CreditCardVisual';
import {
  Bookmark,
  GitCompare,
  ExternalLink,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Gift,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { cardsAPI } from '../services/api';

const FALLBACK_AFFILIATE_LINKS: Record<string, string> = {
  'hdfc-regalia-gold': 'https://bitli.in/sFMo6la',
  'hdfc-upi-rupay': 'https://bitli.in/Ug2j2tp',
  'hdfc-millennia': 'https://bitli.in/nb8lqjI',
  'idfc-first-power-plus': 'https://bitli.in/zCfxn9m',
  'idfc-first-power': 'https://bitli.in/SbafXXK',
  'idfc-first-millennia': 'https://bitli.in/gi8Dc1U',
  'hdfc-shoppers-stop': 'https://bitli.in/Oa71PJR',
  'bpcl-sbi-card': 'https://bitli.in/qrs9HoS',
  'sbi-flipkart': 'https://bitli.in/AJX5Ti8',
  'hdfc-swiggy-ornge': 'https://bitli.in/dqPzFMB',
  'sbi-cashback-card': 'https://bitli.in/qJYtlXw',
  'hsbc-live-plus': 'https://bitli.in/gd8cahh',
  'hdfc-pixel-play': 'https://bitli.in/8Aq5txz',
  'federal-scapia': 'https://linkzip.in/efk86q',
  'bpcl-sbi-octane': 'https://bitli.in/cu7FtQw',
  'indusind-tiger': 'https://bitli.in/2W3JGba',
};

export const RecommendationCard: React.FC<{
  card: CreditCard;
  rank?: number;
  onViewDetails?: (card: CreditCard) => void;
}> = ({ card, rank, onViewDetails }) => {
  const { isCardSaved, toggleSaveCard, user } = useAuth();
  const { compareList, addToCompare, removeFromCompare } = useApp();
  const saved = isCardSaved(card._id);
  const inCompare = compareList.some((c) => c._id === card._id);

  const [eligOpen, setEligOpen] = useState(false);
  const [age, setAge] = useState(24);
  const [salary, setSalary] = useState(30000);
  const [eligChecked, setEligChecked] = useState(false);

  const applyAffiliateUrl = card.affiliateUrl || FALLBACK_AFFILIATE_LINKS[card.slug] || null;
  const userCashback = typeof card.userCashbackAmount === 'number' ? card.userCashbackAmount : 0;
  const usesOfferOtpPage = card.slug === 'federal-scapia';

  const minAge = card.minAge ?? 21;
  const maxAge = card.maxAge ?? 65;
  const minSal = card.minSalaryNumeric ?? 0;

  const evaluateQuickEligibility = () => {
    if (age < minAge || age > maxAge) {
      return { ok: 'no', msg: `Requires age between ${minAge} and ${maxAge} years.` };
    }
    if (card.slug === 'hdfc-upi-rupay') {
      return { ok: 'verify', msg: 'Available only for existing HDFC Bank credit cardholders.' };
    }
    if (minSal > 0) {
      if (salary >= minSal) {
        return { ok: 'yes', msg: `You meet the age (${minAge}–${maxAge}) and ₹${minSal.toLocaleString('en-IN')}+ monthly salary criteria!` };
      }
      return { ok: 'no', msg: `Requires ₹${minSal.toLocaleString('en-IN')}+ monthly salary.` };
    }
    return {
      ok: 'verify',
      msg: `Age (${minAge}–${maxAge}) looks good! Exact salary threshold is not published — verify on official bank page.`,
    };
  };

  const quickResult = eligChecked ? evaluateQuickEligibility() : null;

  const handleTrackApply = () => {
    cardsAPI.trackApply(card._id, user?.fullName || 'Website Visitor').catch(() => {});
  };

  return (
    <div
      className={`rounded-3xl border bg-white p-5 sm:p-6 transition-all duration-200 hover:shadow-md ${
        rank === 1 ? 'border-blue-300 shadow-sm ring-1 ring-blue-100' : 'border-slate-200'
      }`}
    >
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-4 space-y-3.5">
          {rank === 1 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
              <Sparkles className="h-3.5 w-3.5" /> #1 Best Match
            </span>
          )}

          <CreditCardVisual card={card} />

          {userCashback > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-emerald-900">
              <span className="inline-flex items-center gap-2 text-xs font-semibold">
                <Gift className="h-4 w-4 text-emerald-600 shrink-0" />
                User Cashback Bonus
              </span>
              <span className="text-sm font-extrabold text-emerald-700">₹{userCashback}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => toggleSaveCard(card)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                saved ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-blue-600' : ''}`} />
              {saved ? 'Saved' : 'Save'}
            </button>

            <button
              onClick={() => (inCompare ? removeFromCompare(card._id) : addToCompare(card))}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                inCompare ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <GitCompare className="h-3.5 w-3.5" />
              {inCompare ? 'Compared' : 'Compare'}
            </button>

            {onViewDetails && (
              <button
                onClick={() => onViewDetails(card)}
                className="col-span-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-200 transition"
              >
                Full Details &amp; Benefits
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">{card.bankName}</p>
              <h3 className="text-xl font-extrabold text-navy-900 mt-0.5">{card.cardName}</h3>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {card.categories.slice(0, 3).map((cat) => (
                  <span key={cat} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {cat.replace(' Credit Cards', '')}
                  </span>
                ))}
              </div>
            </div>

            {typeof card.matchScore === 'number' && (
              <div className="rounded-2xl bg-navy-900 px-4 py-2 text-center text-white">
                <p className="text-xl font-extrabold leading-none">{card.matchScore}%</p>
                <p className="text-[10px] text-blue-200 mt-0.5">Match</p>
              </div>
            )}
          </div>

          {card.whyRecommended && (
            <p className="rounded-2xl bg-blue-50/70 border border-blue-100 px-3.5 py-2.5 text-xs sm:text-sm text-navy-900">
              <strong className="text-blue-700">Why it fits: </strong>{card.whyRecommended}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
            <div className="rounded-2xl bg-slate-50 p-3 border border-slate-100">
              <p className="text-[11px] text-slate-500">Joining / Annual Fee</p>
              <p className="font-bold text-navy-900 mt-0.5">{card.annualFee || 'Not verified'}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3 border border-slate-100">
              <p className="text-[11px] text-slate-500">Age Requirement</p>
              <p className="font-bold text-navy-900 mt-0.5">{minAge} – {maxAge} yrs</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3 border border-slate-100">
              <p className="text-[11px] text-slate-500">Min Salary / Income</p>
              <p className="font-semibold text-navy-900 mt-0.5 line-clamp-2">{card.minSalaryText || card.eligibility || 'Not verified'}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3 border border-slate-100">
              <p className="text-[11px] text-slate-500">CIBIL &amp; Docs</p>
              <p className="font-semibold text-navy-900 mt-0.5 line-clamp-2">{card.cibilRequirement || '750+ recommended'}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5 text-xs space-y-1">
            <p className="font-bold text-navy-900">Card Cashback &amp; Rewards</p>
            <p className="text-slate-600 leading-relaxed">{card.cashback !== 'Not verified' ? card.cashback : card.rewardPoints}</p>
            <p className="text-[11px] text-slate-500 pt-1">
              <strong>Documents:</strong> {card.documentsRequired || 'PAN Card, Aadhaar, Salary Slip / ITR'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setEligOpen(!eligOpen)}
              className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-bold text-navy-900 hover:bg-slate-100 transition"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Check My Eligibility for {card.cardName}
              </span>
              {eligOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {eligOpen && (
              <div className="border-t border-slate-200 bg-white p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Your Age</label>
                    <input
                      type="number"
                      min={18}
                      max={80}
                      value={age}
                      onChange={(e) => { setAge(Number(e.target.value) || 18); setEligChecked(false); }}
                      className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Monthly Salary (₹)</label>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={salary}
                      onChange={(e) => { setSalary(Number(e.target.value) || 0); setEligChecked(false); }}
                      className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setEligChecked(true)}
                    className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
                  >
                    Check Now
                  </button>
                </div>

                {quickResult && (
                  <div
                    className={`flex items-start gap-2 rounded-xl p-2.5 text-xs font-medium ${
                      quickResult.ok === 'yes'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : quickResult.ok === 'no'
                        ? 'bg-rose-50 text-rose-800 border border-rose-200'
                        : 'bg-blue-50 text-blue-800 border border-blue-200'
                    }`}
                  >
                    {quickResult.ok === 'yes' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    )}
                    <span>{quickResult.msg}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span className="text-[11px]">Verified: {card.lastVerifiedDate}</span>
            <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
              <a
                href={card.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 rounded-xl bg-blue-50 px-3.5 py-2 font-semibold text-blue-700 hover:bg-blue-100 transition"
              >
                Official Bank Page <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {usesOfferOtpPage ? (
                <Link
                  to={`/apply/${card.slug}`}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-navy-900 to-blue-700 px-4 py-2 font-semibold text-white shadow-sm hover:opacity-95 transition"
                >
                  Apply Now <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              ) : applyAffiliateUrl ? (
                <a
                  href={applyAffiliateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleTrackApply}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-navy-900 to-blue-700 px-4 py-2 font-semibold text-white shadow-sm hover:opacity-95 transition"
                >
                  Apply Now <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
