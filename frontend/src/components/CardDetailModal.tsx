import React from 'react';
import { CreditCard } from '../types';
import { X, ExternalLink, Calendar } from 'lucide-react';
import { CreditCardVisual } from './CreditCardVisual';

export const CardDetailModal: React.FC<{ card: CreditCard | null; onClose: () => void }> = ({ card, onClose }) => {
  if (!card) return null;
  const fields = [
    ['Bank Name', card.bankName], ['Card Name', card.cardName], ['Joining Fee', card.joiningFee],
    ['Annual Fee', card.annualFee], ['Fee Waiver Condition', card.feeWaiverCondition],
    ['Reward Points', card.rewardPoints], ['Cashback', card.cashback],
    ['Airport Lounge Access', card.airportLoungeAccess], ['Fuel Surcharge Waiver', card.fuelSurchargeWaiver],
    ['Shopping Offers', card.shoppingOffers], ['Travel Benefits', card.travelBenefits],
    ['Dining Benefits', card.diningBenefits], ['Forex Markup', card.forexMarkup], ['Eligibility', card.eligibility],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-bold uppercase text-indigo-600">{card.bankName}</p>
            <h2 className="text-xl font-bold text-navy-900">{card.cardName}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <div className="my-4 max-w-sm"><CreditCardVisual card={card} compact /></div>
        <div className="divide-y divide-slate-100 text-sm">
          {fields.map(([label, value]) => (
            <div key={label} className="grid grid-cols-3 gap-3 py-2.5">
              <span className="font-medium text-slate-500">{label}</span>
              <span className="col-span-2 text-navy-900">{value || 'Not verified'}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500"><Calendar className="h-3.5 w-3.5" /> Information checked: {card.lastVerifiedDate}</span>
          <a href={card.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-900">
            Visit Official Issuer Website <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
