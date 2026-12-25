import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardsAPI } from '../services/api';
import { CreditCard } from '../types';
import { RecommendationCard } from '../components/RecommendationCard';
import { CardDetailModal } from '../components/CardDetailModal';
import { ShieldCheck, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';

interface EligibilityResult {
  card: CreditCard;
  status: 'eligible' | 'verify' | 'unlikely';
  note: string;
}

const evaluateCardEligibility = (
  card: CreditCard,
  age: number,
  employment: 'salaried' | 'self_employed' | 'student',
  monthlyIncome: number,
  cibil: 'new' | 'below_700' | '700_749' | '750_plus',
  hasExistingHdfcCard: boolean
): EligibilityResult => {
  if (age < 18) {
    return { card, status: 'unlikely', note: 'Minimum age 18–21 years is required by issuers.' };
  }

  if (card.slug === 'hdfc-upi-rupay') {
    if (!hasExistingHdfcCard) {
      return { card, status: 'unlikely', note: 'Issued as a virtual floater card for existing HDFC Bank credit cardholders.' };
    }
    return { card, status: 'eligible', note: 'Matches criterion: existing HDFC Bank credit cardholder.' };
  }

  if (employment === 'student') {
    return {
      card,
      status: 'verify',
      note: 'Most unsecured cards require regular income; check issuer student/FD-backed card rules.',
    };
  }

  if (age < 21) {
    return { card, status: 'unlikely', note: 'Most Indian bank credit cards require minimum age 21+.' };
  }

  if (cibil === 'below_700') {
    return { card, status: 'unlikely', note: 'Credit score below 700 lowers unsecured card approval chances; verify issuer norms.' };
  }

  // Known income/age rules from verified catalog
  if (card.slug === 'hdfc-pixel-play' || card.slug === 'idfc-first-millennia') {
    if (monthlyIncome >= 25000) {
      return { card, status: 'eligible', note: 'Meets typical ₹25,000+ monthly income and age 21+ criteria.' };
    }
    return { card, status: 'unlikely', note: 'Typically requires ₹25,000+ monthly income (or FD-backed option).' };
  }

  if (card.slug === 'hdfc-shoppers-stop' || card.slug === 'hdfc-swiggy-ornge') {
    if (monthlyIncome >= 20000) {
      return { card, status: 'eligible', note: 'Meets typical ₹20,000+ monthly income and age 21+ criteria.' };
    }
    return { card, status: 'unlikely', note: 'Typically requires ₹20,000+ monthly salaried income or ITR > ₹6L.' };
  }

  if (card.slug === 'idfc-first-power' || card.slug === 'idfc-first-power-plus') {
    if (employment === 'self_employed' && age < 25) {
      return { card, status: 'unlikely', note: 'IDFC FIRST self-employed applicants typically require age 25+.' };
    }
    if (monthlyIncome >= 25000) {
      return { card, status: 'eligible', note: 'Meets age and stable income profile; final approval subject to IDFC FIRST checks.' };
    }
    return { card, status: 'verify', note: 'Exact minimum income threshold Not verified — verify on IDFC FIRST official page.' };
  }

  if (card.slug === 'hdfc-regalia-gold') {
    if (monthlyIncome >= 75000 && cibil === '750_plus') {
      return { card, status: 'eligible', note: 'Strong income & 750+ score aligns well with mid-to-high tier cards.' };
    }
    return { card, status: 'verify', note: 'Mid-to-high salaried/ITR eligibility (exact threshold Not verified — check HDFC Bank).' };
  }

  // Cards where exact income threshold is "Not verified" in catalog
  if (monthlyIncome >= 25000 && (cibil === '750_plus' || cibil === '700_749')) {
    return { card, status: 'verify', note: 'Exact issuer income threshold Not verified — check official bank eligibility before applying.' };
  }

  return { card, status: 'verify', note: 'Issuer eligibility criteria Not verified — check the Official Bank Page.' };
};

export const EligibilityPage: React.FC = () => {
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [age, setAge] = useState<number>(24);
  const [employment, setEmployment] = useState<'salaried' | 'self_employed' | 'student'>('salaried');
  const [monthlyIncome, setMonthlyIncome] = useState<number>(35000);
  const [cibil, setCibil] = useState<'new' | 'below_700' | '700_749' | '750_plus'>('750_plus');
  const [hasExistingHdfcCard, setHasExistingHdfcCard] = useState<boolean>(false);
  const [checked, setChecked] = useState<boolean>(false);
  const [detailCard, setDetailCard] = useState<CreditCard | null>(null);

  useEffect(() => {
    cardsAPI.getAll().then((res) => setCards(res.data.cards || [])).finally(() => setLoading(false));
  }, []);

  const results: EligibilityResult[] = cards.map((c) =>
    evaluateCardEligibility(c, age, employment, monthlyIncome, cibil, hasExistingHdfcCard)
  );

  const eligibleList = results.filter((r) => r.status === 'eligible');
  const verifyList = results.filter((r) => r.status === 'verify');
  const unlikelyList = results.filter((r) => r.status === 'unlikely');

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="rounded-3xl bg-gradient-to-br from-navy-900 via-blue-900 to-indigo-900 p-6 sm:p-8 text-white shadow-md">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200 mb-3">
            <ShieldCheck className="h-3.5 w-3.5" /> Credit Card Eligibility Checker
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Check Your Credit Card Eligibility</h1>
          <p className="mt-1 text-sm text-blue-100 max-w-2xl">
            Enter your age, income, and employment profile to see which cards match publicly stated issuer criteria. No PAN, Aadhaar, or card numbers required.
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setChecked(true);
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Your Age (Years)</label>
              <input
                type="number"
                min={18}
                max={80}
                value={age}
                onChange={(e) => setAge(Number(e.target.value) || 18)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Employment Type</label>
              <select
                value={employment}
                onChange={(e) => setEmployment(e.target.value as any)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="salaried">Salaried</option>
                <option value="self_employed">Self-Employed / Business</option>
                <option value="student">Student / No Fixed Income</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Monthly Net Income (₹)</label>
              <select
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value={15000}>Below ₹20,000</option>
                <option value={22000}>₹20,000 – ₹24,999</option>
                <option value={35000}>₹25,000 – ₹49,999</option>
                <option value={60000}>₹50,000 – ₹74,999</option>
                <option value={90000}>₹75,000+</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Estimated CIBIL Score</label>
              <select
                value={cibil}
                onChange={(e) => setCibil(e.target.value as any)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="750_plus">750+ (Excellent)</option>
                <option value="700_749">700 – 749 (Good)</option>
                <option value="new">New to Credit (No CIBIL yet)</option>
                <option value="below_700">Below 700</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={hasExistingHdfcCard}
                onChange={(e) => setHasExistingHdfcCard(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              I already hold an active HDFC Bank Credit Card
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-navy-900 to-blue-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
            >
              <Sparkles className="h-4 w-4" /> Check Eligible Cards
            </button>
          </div>
        </form>

        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <span>
            <strong>Important Disclaimer:</strong> This is an educational estimate based on publicly stated issuer criteria—not a bank guarantee. Final approval depends on the bank&apos;s internal credit & KYC checks.
          </span>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">Loading credit cards...</div>
        ) : checked ? (
          <div className="space-y-8">
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 text-xl font-bold text-emerald-800">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Likely Eligible Matches ({eligibleList.length})
              </h2>
              {eligibleList.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
                  No cards strictly matched verified thresholds for this profile—check the “Verify with Issuer” cards below or consider an FD-backed secured card.
                </div>
              ) : (
                <div className="space-y-4">
                  {eligibleList.map((item, i) => (
                    <div key={item.card._id} className="space-y-2">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {item.note}
                      </div>
                      <RecommendationCard card={item.card} rank={i + 1} onViewDetails={setDetailCard} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {verifyList.length > 0 && (
              <section className="space-y-4">
                <h2 className="flex items-center gap-2 text-xl font-bold text-navy-900">
                  <AlertCircle className="h-5 w-5 text-blue-600" /> Verify Issuer Criteria ({verifyList.length})
                </h2>
                <div className="space-y-4">
                  {verifyList.map((item) => (
                    <div key={item.card._id} className="space-y-2">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-blue-800">
                        <AlertCircle className="h-3.5 w-3.5" /> {item.note}
                      </div>
                      <RecommendationCard card={item.card} onViewDetails={setDetailCard} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {unlikelyList.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold text-slate-600">Criteria Not Met ({unlikelyList.length})</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {unlikelyList.map((item) => (
                    <div key={item.card._id} className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
                      <p className="font-bold text-navy-900">{item.card.cardName}</p>
                      <p className="text-rose-700 mt-1">{item.note}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : null}
      </div>

      <CardDetailModal card={detailCard} onClose={() => setDetailCard(null)} />
    </DashboardLayout>
  );
};
