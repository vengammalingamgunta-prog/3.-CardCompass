import React from 'react';
import { CreditCard } from '../types';
import { Wifi } from 'lucide-react';

const NetworkBadge: React.FC<{ network: string }> = ({ network }) => {
  const lower = network.toLowerCase();
  if (lower.includes('mastercard')) {
    return (
      <div className="flex items-center gap-1.5">
        <div className="flex -space-x-2">
          <span className="h-5 w-5 rounded-full bg-red-500/90 inline-block" />
          <span className="h-5 w-5 rounded-full bg-amber-400/90 inline-block" />
        </div>
        <span className="text-[10px] font-bold tracking-wider text-white/90">mastercard</span>
      </div>
    );
  }
  if (lower.includes('rupay')) {
    return <span className="text-xs font-extrabold italic tracking-wide text-cyan-200">RuPay</span>;
  }
  return <span className="text-sm font-black italic tracking-wider text-white">VISA</span>;
};

export const CreditCardVisual: React.FC<{ card: CreditCard; compact?: boolean }> = ({ card, compact }) => {
  const gradient = card.cardGradient || 'from-blue-700 via-blue-800 to-slate-950';

  return (
    <div
      className={`group relative aspect-[1.586/1] w-full overflow-hidden rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-xl ring-1 ring-white/20 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${
        compact ? 'p-4' : 'p-5'
      } flex flex-col justify-between select-none`}
    >
      {/* Realistic physical card light sheen & curved wave accent */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-sky-300/15 blur-2xl transition-transform duration-500 group-hover:scale-125" />
      <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-blue-400/20 blur-2xl" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.18)_0%,rgba(255,255,255,0.03)_40%,transparent_60%)]" />

      {/* Top Row: Bank Name + Contactless Wave */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.8)]" />
          <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-blue-100">
            {card.bankName}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {card.isLifetimeFree && (
            <span className="rounded-full border border-emerald-300/40 bg-emerald-400/20 px-2 py-0.5 text-[9px] font-bold tracking-wide text-emerald-100 backdrop-blur-sm">
              LIFETIME FREE
            </span>
          )}
          <Wifi className="h-4 w-4 rotate-90 text-blue-100/80" />
        </div>
      </div>

      {/* Middle Row: Realistic Gold/Silver EMV Chip + Masked Pattern */}
      <div className="relative z-10 flex items-center justify-between gap-3 my-auto">
        <div className="relative h-8 w-11 rounded-md border border-amber-100/60 bg-gradient-to-br from-amber-100 via-yellow-300 to-amber-500 shadow-md">
          <div className="absolute inset-x-0 top-1/2 h-[1px] -translate-y-1/2 bg-amber-900/35" />
          <div className="absolute inset-y-0 left-1/3 w-[1px] bg-amber-900/35" />
          <div className="absolute inset-y-0 right-1/3 w-[1px] bg-amber-900/35" />
          <div className="absolute inset-1.5 rounded-[3px] border border-amber-900/30" />
        </div>
        <p className="font-mono text-[13px] font-semibold tracking-[0.22em] text-blue-100/85 drop-shadow-sm">
          ••••  ••••  ••••  ••••
        </p>
      </div>

      {/* Bottom Row: Embossed Card Name + Network Mark */}
      <div className="relative z-10 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-blue-200/75">
            CardCompass Member
          </p>
          <p className={`truncate font-bold tracking-wide text-white drop-shadow-sm ${compact ? 'text-xs' : 'text-sm'}`}>
            {card.cardName}
          </p>
        </div>
        <div className="shrink-0">
          <NetworkBadge network={card.network} />
        </div>
      </div>
    </div>
  );
};
