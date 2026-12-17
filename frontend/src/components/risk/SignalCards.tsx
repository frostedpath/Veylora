import React from 'react';
import type { SignalDetail } from '../../types/risk';
import { Bot, Repeat, MessageSquareWarning, Building2 } from 'lucide-react';
import { useAppStore } from '../../store/appStore';

interface SignalCardsProps {
  signals: {
    synthetic_voice: SignalDetail;
    injection: SignalDetail;
    intent: SignalDetail;
    context: SignalDetail;
  };
}

export const SignalCards: React.FC<SignalCardsProps> = ({ signals }) => {
  const { acousticTelemetry } = useAppStore();

  const cards = [
    {
      title: 'AI Synthetic Voice',
      score: signals.synthetic_voice.risk,
      reason: signals.synthetic_voice.reason || 'Audio spectrum normal',
      confidence: signals.synthetic_voice.confidence,
      icon: Bot,
      subBadge: null
    },
    {
      title: 'Replay / Injection (L2)',
      score: signals.injection.risk,
      reason: signals.injection.reason || 'Stream continuity valid',
      confidence: signals.injection.confidence,
      icon: Repeat,
      subBadge: acousticTelemetry?.replay_risk !== undefined && acousticTelemetry?.stream_integrity_risk !== undefined
        ? `Replay: ${Math.round(acousticTelemetry.replay_risk)}% • Stream: ${Math.round(acousticTelemetry.stream_integrity_risk)}%`
        : 'Stream Integrity'
    },
    {
      title: 'Social Engineering Intent',
      score: signals.intent.risk,
      reason: signals.intent.reason || 'Standard conversation',
      confidence: signals.intent.confidence,
      icon: MessageSquareWarning,
    },
    {
      title: 'Transaction Context',
      score: signals.context.risk,
      reason: signals.context.reason || 'Standard transaction context',
      confidence: signals.context.confidence,
      icon: Building2,
    },
  ];

  const getColorByScore = (s: number) => {
    if (s < 30) return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
    if (s < 60) return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
    if (s < 80) return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
    return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((c, idx) => {
        const Icon = c.icon;
        const colorClass = getColorByScore(c.score);
        return (
          <div
            key={idx}
            className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                {c.title}
              </span>
              <div className={`p-2 rounded-lg border ${colorClass}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline justify-between mb-2">
              <span className="text-3xl font-extrabold text-[var(--color-text-primary)]">
                {Math.round(c.score)}
                <span className="text-xs font-normal text-[var(--color-text-secondary)]"> / 100</span>
              </span>
              <span className="text-xs text-[var(--color-text-secondary)] font-medium">
                Conf: {Math.round(c.confidence * 100)}%
              </span>
            </div>

            <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2 min-h-[32px]">
              {c.reason}
            </p>

            {c.subBadge && (
              <div className="mt-2.5 pt-2 border-t border-[var(--color-border)]/60 flex items-center justify-between">
                <span className="text-[10px] font-mono font-medium text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20">
                  {c.subBadge}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
