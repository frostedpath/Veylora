import React from 'react';
import type { RiskState, PolicyAction } from '../../types/risk';
import { ShieldCheck, AlertTriangle, ShieldAlert, Ban } from 'lucide-react';

interface RiskScoreProps {
  score: number;
  state: RiskState;
  policy: PolicyAction;
  reasons: string[];
}

export const RiskScore: React.FC<RiskScoreProps> = ({ score, state, policy, reasons }) => {
  const getBadgeStyle = () => {
    switch (state) {
      case 'SAFE':
        return {
          bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500',
          icon: ShieldCheck,
          accent: 'text-emerald-500',
          desc: 'No strong evidence of voice spoofing or fraud intent.'
        };
      case 'CAUTION':
        return {
          bg: 'bg-amber-500/10 border-amber-500/30 text-amber-500',
          icon: AlertTriangle,
          accent: 'text-amber-500',
          desc: 'Unusual patterns detected. Heightened monitoring active.'
        };
      case 'SUSPICIOUS':
        return {
          bg: 'bg-orange-500/10 border-orange-500/30 text-orange-500',
          icon: ShieldAlert,
          accent: 'text-orange-500',
          desc: 'Significant attack evidence. Verification required.'
        };
      case 'CRITICAL':
      default:
        return {
          bg: 'bg-rose-500/15 border-rose-500/40 text-rose-500',
          icon: Ban,
          accent: 'text-rose-500 animate-pulse',
          desc: 'Combined synthetic voice & high-risk social engineering detected!'
        };
    }
  };

  const style = getBadgeStyle();
  const StateIcon = style.icon;

  return (
    <div className={`p-6 rounded-2xl border bg-[var(--color-surface)] shadow-sm relative overflow-hidden transition-all duration-300 ${style.bg.split(' ')[1]}`}>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className={`text-6xl font-black tracking-tight ${style.accent}`}>
              {Math.round(score)}
            </div>
            <span className="text-xs text-[var(--color-text-secondary)] font-semibold absolute -top-1 -right-6">/ 100</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider border ${style.bg}`}>
                {state}
              </span>
              <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Policy: <strong className="text-[var(--color-text-primary)]">{policy}</strong>
              </span>
            </div>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">{style.desc}</p>
          </div>
        </div>

        <div className="w-full md:w-auto md:max-w-md bg-[var(--color-surface-alt)] p-3 rounded-xl border border-[var(--color-border)]">
          <div className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <StateIcon className="w-3.5 h-3.5" />
            Decision Intelligence & Primary Signals
          </div>
          <ul className="text-xs space-y-1 text-[var(--color-text-primary)]">
            {reasons.slice(0, 3).map((r, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-rose-500 font-bold">•</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
