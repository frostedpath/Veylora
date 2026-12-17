import React, { useEffect, useRef } from 'react';
import type { RiskState, PolicyAction } from '../../types/risk';
import { ShieldCheck, AlertTriangle, ShieldAlert, Ban } from 'lucide-react';

interface RiskGaugeProps {
  score: number;
  state: RiskState;
  policy: PolicyAction;
  reasons: string[];
  history: number[];
}

const STATE_CONFIG: Record<RiskState, { color: string; glow: string; label: string; desc: string; icon: any }> = {
  SAFE:       { color: '#10b981', glow: 'rgba(16,185,129,0.35)', label: 'SAFE',       desc: 'No strong evidence of voice spoofing or fraud intent.',            icon: ShieldCheck  },
  CAUTION:    { color: '#f59e0b', glow: 'rgba(245,158,11,0.35)', label: 'CAUTION',    desc: 'Unusual patterns detected. Heightened monitoring active.',          icon: AlertTriangle },
  SUSPICIOUS: { color: '#f97316', glow: 'rgba(249,115,22,0.35)', label: 'SUSPICIOUS', desc: 'Significant attack evidence. Verification required.',               icon: ShieldAlert   },
  CRITICAL:   { color: '#f43f5e', glow: 'rgba(244,63,94,0.40)',  label: 'CRITICAL',   desc: 'Synthetic voice & high-risk social engineering detected!',           icon: Ban           },
};

export const RiskGauge: React.FC<RiskGaugeProps> = ({ score, state, policy, reasons, history }) => {
  const cfg = STATE_CONFIG[state] ?? STATE_CONFIG.SAFE;
  const StateIcon = cfg.icon;

  const sparkRef = useRef<HTMLCanvasElement>(null);

  // Sparkline
  useEffect(() => {
    const canvas = sparkRef.current;
    if (!canvas || history.length < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const pts = history.slice(-30);
    const max = 100;
    const step = w / (pts.length - 1);

    // Gradient fill
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `${cfg.color}55`);
    grad.addColorStop(1, `${cfg.color}00`);

    ctx.beginPath();
    pts.forEach((v, i) => {
      const x = i * step;
      const y = h - (v / max) * h;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.lineTo((pts.length - 1) * step, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    ctx.beginPath();
    pts.forEach((v, i) => {
      const x = i * step;
      const y = h - (v / max) * h;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [history, cfg.color]);

  return (
    <div
      className="p-5 rounded-2xl border bg-[var(--color-surface)] shadow-sm relative overflow-hidden transition-all duration-500"
      style={{ borderColor: `${cfg.color}40` }}
    >
      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-700"
        style={{ background: `radial-gradient(ellipse at 50% 0%, ${cfg.glow} 0%, transparent 65%)` }}
      />

      <div className="relative flex flex-col md:flex-row items-center gap-6">
        {/* ── Numeric Risk Score (out of 100) ── */}
        <div className="shrink-0 flex flex-col items-center justify-center p-5 rounded-2xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] min-w-[190px] shadow-sm">
          <span className="text-[11px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1">
            Risk Score
          </span>
          <div className="flex items-baseline gap-1.5 my-1">
            <span
              className="text-6xl font-black font-mono tracking-tight transition-colors duration-300"
              style={{ color: cfg.color }}
            >
              {Math.round(score)}
            </span>
            <span className="text-lg font-bold text-[var(--color-text-secondary)]">/ 100</span>
          </div>
          <span
            className="mt-1 text-xs font-extrabold uppercase tracking-widest px-3 py-1 rounded-md border flex items-center gap-1.5"
            style={{ color: cfg.color, borderColor: `${cfg.color}40`, background: `${cfg.color}15` }}
          >
            <StateIcon className="w-3.5 h-3.5" />
            {cfg.label}
          </span>
        </div>

        {/* ── Right Column ── */}
        <div className="flex-1 space-y-4 min-w-0">
          {/* State + Policy badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider border"
              style={{ color: cfg.color, borderColor: `${cfg.color}40`, background: `${cfg.color}15` }}
            >
              <StateIcon className="w-3.5 h-3.5" />
              {cfg.label}
            </span>
            <span className="px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-alt)] text-xs font-semibold text-[var(--color-text-secondary)]">
              Policy: <strong className="text-[var(--color-text-primary)]">{policy}</strong>
            </span>
          </div>

          <p className="text-sm font-medium text-[var(--color-text-primary)]">{cfg.desc}</p>

          {/* Decision reasons */}
          <div className="bg-[var(--color-surface-alt)] p-3 rounded-xl border border-[var(--color-border)]">
            <p className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <StateIcon className="w-3 h-3" /> Decision Intelligence
            </p>
            <ul className="text-xs space-y-1 text-[var(--color-text-primary)]">
              {reasons.slice(0, 3).map((r, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span style={{ color: cfg.color }} className="font-bold shrink-0">•</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Sparkline history */}
          {history.length > 2 && (
            <div>
              <p className="text-[10px] font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1">
                Risk Score History (last {Math.min(30, history.length)} readings)
              </p>
              <div className="h-12 w-full rounded-lg overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface-alt)]">
                <canvas ref={sparkRef} width={400} height={48} className="w-full h-full" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
