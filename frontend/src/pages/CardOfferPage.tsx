import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardsAPI } from '../services/api';
import { CreditCard } from '../types';
import { CreditCardVisual } from '../components/CreditCardVisual';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  ShieldCheck,
  Plane,
  Gift,
  Coins,
  BadgeCheck,
} from 'lucide-react';

const LINKZIP_AND_AFFILIATE_FALLBACKS: Record<string, string> = {
  'federal-scapia': 'https://linkzip.in/efk86q',
  'hdfc-shoppers-stop': 'https://linkzip.in/w3akdu',
  'bpcl-sbi-card': 'https://linkzip.in/r3b2as',
  'hdfc-swiggy-ornge': 'https://linkzip.in/buyw63',
  'sbi-flipkart': 'https://linkzip.in/e91df7',
  'sbi-cashback-card': 'https://linkzip.in/92gv00',
  'hdfc-regalia-gold': 'https://linkzip.in/k9dba6',
  'indusind-tiger': 'https://linkzip.in/qg5719',
  'hdfc-millennia': 'https://bitli.in/nb8lqjI',
  'hsbc-live-plus': 'https://bitli.in/gd8cahh',
  'bpcl-sbi-octane': 'https://bitli.in/cu7FtQw',
  'hdfc-pixel-play': 'https://bitli.in/8Aq5txz',
  'hdfc-upi-rupay': 'https://bitli.in/Ug2j2tp',
  'idfc-first-power': 'https://bitli.in/SbafXXK',
  'idfc-first-power-plus': 'https://bitli.in/zCfxn9m',
  'idfc-first-millennia': 'https://bitli.in/gi8Dc1U',
};

const isMeaningful = (val?: string) =>
  Boolean(val && val !== 'Not verified' && !val.toLowerCase().startsWith('none') && !val.toLowerCase().startsWith('not applicable'));

export const CardOfferPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [card, setCard] = useState<CreditCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [demoNotice, setDemoNotice] = useState('');
  const [verifiedUrl, setVerifiedUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [whyWhatsappOpen, setWhyWhatsappOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setOtpSent(false);
    setOtp('');
    setDemoNotice('');
    setVerifiedUrl('');
    setError('');
    cardsAPI
      .getBySlug(slug)
      .then((res) => setCard(res.data.card))
      .catch(() => setError('Could not load credit card offer.'))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setError('');
    setDemoNotice('');
    setBusy(true);
    try {
      const { data } = await cardsAPI.sendApplyOtp(slug, phone);
      setOtpSent(true);
      setDemoNotice(data.notice || '');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to send OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setError('');
    setBusy(true);
    try {
      const { data } = await cardsAPI.verifyApplyOtp(slug, phone, otp);
      const targetUrl =
        data.redirectUrl ||
        card?.affiliateUrl ||
        LINKZIP_AND_AFFILIATE_FALLBACKS[slug] ||
        card?.officialUrl ||
        '';
      setVerifiedUrl(targetUrl);
      if (targetUrl) {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid OTP.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-16 text-center text-sm text-slate-500">Loading card offer...</div>
      </DashboardLayout>
    );
  }

  if (!card) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-600">{error || 'Card not found.'}</p>
          <Link to="/explore" className="inline-block rounded-xl bg-navy-900 px-5 py-2 text-xs font-semibold text-white">
            Back to Explore Cards
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const userCashback = typeof card.userCashbackAmount === 'number' ? card.userCashbackAmount : 0;

  const primaryHighlight = isMeaningful(card.cashback) ? card.cashback : card.rewardPoints;
  const secondaryHighlight = card.hasLoungeAccess && isMeaningful(card.airportLoungeAccess)
    ? card.airportLoungeAccess
    : isMeaningful(card.shoppingOffers)
    ? card.shoppingOffers
    : isMeaningful(card.travelBenefits)
    ? card.travelBenefits
    : `Network: ${card.network}`;
  const tertiaryHighlight = isMeaningful(card.fuelSurchargeWaiver)
    ? card.fuelSurchargeWaiver
    : isMeaningful(card.diningBenefits)
    ? card.diningBenefits
    : `Annual Fee: ${card.annualFee}`;

  const aboutBullets = [
    isMeaningful(card.cashback) ? `Cashback: ${card.cashback}` : null,
    isMeaningful(card.rewardPoints) ? `Rewards: ${card.rewardPoints}` : null,
    isMeaningful(card.shoppingOffers) ? `Shopping: ${card.shoppingOffers}` : null,
    isMeaningful(card.diningBenefits) ? `Dining: ${card.diningBenefits}` : null,
    isMeaningful(card.travelBenefits) ? `Travel: ${card.travelBenefits}` : null,
    isMeaningful(card.airportLoungeAccess) ? `Airport Lounge: ${card.airportLoungeAccess}` : null,
    isMeaningful(card.fuelSurchargeWaiver) ? `Fuel Waiver: ${card.fuelSurchargeWaiver}` : null,
    isMeaningful(card.forexMarkup) ? `Forex Markup: ${card.forexMarkup}` : null,
  ].filter(Boolean) as string[];

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-xl space-y-6 pb-10">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md">
          <div className="bg-gradient-to-b from-blue-50 via-indigo-50/40 to-white px-6 pt-7 pb-6 text-center space-y-5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-blue-200 px-3.5 py-1 text-[11px] font-bold text-blue-700 shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> CardCompass Verified Offer
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500">Apply for</p>
              <h1 className="text-2xl font-extrabold text-navy-900 mt-0.5">{card.cardName}</h1>
            </div>

            <div className="mx-auto max-w-xs">
              <CreditCardVisual card={card} compact />
            </div>

            <p className="text-[11px] text-slate-500">Bank approval is subject to issuer eligibility checks</p>

            <div className="space-y-1">
              <span className="inline-block rounded-lg border border-slate-200 bg-white px-3 py-0.5 text-xs font-semibold text-slate-600">
                and get
              </span>
              <p className="text-xs font-bold text-navy-900 pt-1">Cashback Reward worth</p>
              <p className="text-4xl sm:text-5xl font-black tracking-tight text-navy-900">
                ₹{userCashback.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] italic text-slate-500">*only on successful card activation</p>
            </div>
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 p-6 space-y-4">
            {error && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">{error}</div>}
            {demoNotice && !verifiedUrl && <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-xs font-semibold text-blue-800">{demoNotice}</div>}

            {verifiedUrl ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-3">
                <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
                <p className="text-sm font-bold text-emerald-900">OTP Verified! Your ₹{userCashback} Cashback tracking is linked to +91 {phone}.</p>
                <a
                  href={verifiedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 px-5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition"
                >
                  Open {card.cardName} Application Page <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            ) : !otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-3">
                <label className="block text-xs font-bold text-navy-900">Enter your WhatsApp number</label>
                <div className="flex items-center rounded-2xl border border-slate-300 bg-white px-3.5 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
                  <span className="pr-2.5 text-sm font-bold text-slate-500 border-r border-slate-200">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="flex-1 pl-3 text-sm font-medium text-navy-900 focus:outline-none"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy || phone.length < 10}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 to-blue-700 py-3.5 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:bg-slate-300 disabled:from-slate-300 disabled:to-slate-300 transition"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Get OTP <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-navy-900">Enter 4-digit OTP for +91 {phone}</span>
                  <button type="button" onClick={() => { setOtpSent(false); setOtp(''); setDemoNotice(''); }} className="font-semibold text-blue-600 hover:underline">
                    Change Number
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={4}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 4-digit OTP"
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-center text-lg font-bold tracking-[0.4em] text-navy-900 focus:border-blue-500 focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  disabled={busy || otp.length < 4}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Verify OTP &amp; Continue to Application
                </button>
              </form>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => setWhyWhatsappOpen(!whyWhatsappOpen)}
                className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <span>Why do we need your WhatsApp?</span>
                <Info className="h-4 w-4 text-slate-400" />
              </button>
              {whyWhatsappOpen && (
                <p className="border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-500 leading-relaxed">
                  Your number links your application session so we can track your approval status and confirm your ₹{userCashback} Cashback Reward cleanly.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-center text-xs font-extrabold uppercase tracking-widest text-slate-500">Card Benefits</p>

          <div className="rounded-3xl border border-amber-200/70 bg-gradient-to-br from-amber-50 to-yellow-50/40 p-6 text-center space-y-2">
            <Gift className="mx-auto h-8 w-8 text-amber-600" />
            <h3 className="text-lg font-extrabold text-navy-900">Top Cashback &amp; Rewards</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{primaryHighlight}</p>
          </div>

          <div className="rounded-3xl border border-purple-200/70 bg-gradient-to-br from-purple-50 to-indigo-50/40 p-6 text-center space-y-2">
            <Plane className="mx-auto h-8 w-8 text-purple-600" />
            <h3 className="text-lg font-extrabold text-navy-900">
              {card.hasLoungeAccess ? 'Airport Lounge & Travel Perks' : 'Shopping & Lifestyle Privileges'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">{secondaryHighlight}</p>
          </div>

          <div className="rounded-3xl border border-sky-200/70 bg-gradient-to-br from-sky-50 to-blue-50/40 p-6 text-center space-y-2">
            <Coins className="mx-auto h-8 w-8 text-blue-600" />
            <h3 className="text-lg font-extrabold text-navy-900">Value &amp; Fee Benefits</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{tertiaryHighlight} • {card.feeWaiverCondition}</p>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => setTermsOpen(!termsOpen)}
            className="flex w-full items-center justify-between px-6 py-4 text-left"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-navy-900">Terms and Conditions</span>
              <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">IMPORTANT</span>
            </div>
            {termsOpen ? <ChevronUp className="h-4 w-4 text-slate-500" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
          </button>

          {termsOpen && (
            <div className="border-t border-slate-100 px-6 py-5 space-y-5 text-xs text-slate-700 leading-relaxed">
              <div>
                <p className="font-bold text-navy-900">Cashback on Credit Card Activation: ₹{userCashback}</p>
                <p className="text-slate-500 mt-0.5">Automatically synced from Host Cashback Settings.</p>
              </div>

              <div>
                <p className="font-bold text-navy-900 mb-1">About your Reward</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Application tracking updates within 72 hours of application submission.</li>
                  <li>Cashback reward of ₹{userCashback} is confirmed after successful card approval and activation.</li>
                </ul>
              </div>

              <div>
                <p className="font-bold text-navy-900 mb-1">About {card.cardName}</p>
                <ul className="list-disc pl-5 space-y-1">
                  {aboutBullets.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="font-bold text-navy-900 mb-1">Eligibility Criteria</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Age: {card.minAge ?? 21} to {card.maxAge ?? 65} years</li>
                  <li>Income / Eligibility: {card.minSalaryText || card.eligibility}</li>
                  <li>Credit Score: {card.cibilRequirement || '750+ recommended'}</li>
                </ul>
              </div>

              <div>
                <p className="font-bold text-navy-900 mb-1">Fees &amp; Charges</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Joining Fee: {card.joiningFee}</li>
                  <li>Annual Fee: {card.annualFee} ({card.feeWaiverCondition})</li>
                </ul>
              </div>

              <div>
                <p className="font-bold text-navy-900 mb-1">Documents Needed</p>
                <p>{card.documentsRequired || 'PAN Card, Aadhaar / Address Proof, Income Proof, Photograph'}</p>
              </div>

              <div>
                <p className="font-bold text-navy-900 mb-1">How to Avail the Offer</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Verify your mobile number above to be redirected to the partner application page.</li>
                  <li>Complete the application in the same browser session without switching apps.</li>
                </ul>
              </div>

              <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100 flex items-center gap-2 text-[11px] text-slate-600">
                <BadgeCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Reward applies only on successful card issuance and activation per issuer terms.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
