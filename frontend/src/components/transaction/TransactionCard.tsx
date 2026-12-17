import React, { useState, useEffect } from 'react';
import { 
  PauseCircle, 
  CheckCircle, 
  AlertOctagon, 
  UserCheck, 
  ShieldAlert, 
  Lock, 
  PhoneCall, 
  ShieldCheck, 
  Edit3, 
  Check, 
  X 
} from 'lucide-react';

interface TransactionCardProps {
  status: string;
  recommendation: string;
  verificationStatus?: string;
  riskState?: string;
  transactionValue?: number;
  onVerify: () => void;
  onApprove: () => void;
  onReject: () => void;
  onUpdateTransactionValue?: (value: number) => void;
}

export const TransactionCard: React.FC<TransactionCardProps> = ({
  status,
  recommendation,
  verificationStatus = 'UNVERIFIED',
  riskState,
  transactionValue = 2500000,
  onVerify,
  onApprove,
  onReject,
  onUpdateTransactionValue
}) => {
  const isPaused = status === 'PAUSED';
  const isApproved = status === 'APPROVED';
  const isBlocked = status === 'BLOCKED';
  const isCritical = riskState === 'CRITICAL';

  const [isEditing, setIsEditing] = useState(false);
  const [inputVal, setInputVal] = useState<string>(String(transactionValue));

  useEffect(() => {
    setInputVal(String(transactionValue));
  }, [transactionValue]);

  const handleSaveAmount = () => {
    const num = parseFloat(inputVal.replace(/,/g, ''));
    if (!isNaN(num) && num >= 0) {
      onUpdateTransactionValue?.(num);
    }
    setIsEditing(false);
  };

  return (
    <div className="p-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm space-y-4">
      {/* Header Bar */}
      <div className="border-b border-[var(--color-border)] pb-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-sm text-[var(--color-text-primary)]">Downstream Transaction Gate</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-500 border border-blue-500/20 whitespace-nowrap">
                SECURITY INTERLOCK
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">Mandatory human authorization &amp; policy interception</p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
            <span className="text-xs font-semibold text-[var(--color-text-secondary)]">Status:</span>
            {isPaused && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20 animate-pulse">
                <PauseCircle className="w-3.5 h-3.5" />
                PAUSED
              </span>
            )}
            {isApproved && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <CheckCircle className="w-3.5 h-3.5" />
                AUTHORIZED
              </span>
            )}
            {isBlocked && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                <AlertOctagon className="w-3.5 h-3.5" />
                BLOCKED
              </span>
            )}
            {!isPaused && !isApproved && !isBlocked && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                MONITORING
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Intercept Context Matrix */}
      <div className="bg-[var(--color-surface-alt)] p-3.5 rounded-xl border border-[var(--color-border)] space-y-3">
        {/* Dynamic Intercepted Amount Row */}
        <div className="pb-3 border-b border-[var(--color-border)]/70">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
              Intercepted Amount
            </span>
            {onUpdateTransactionValue && !isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="text-[11px] text-blue-500 hover:text-blue-600 flex items-center gap-1 font-semibold cursor-pointer px-1.5 py-0.5 rounded hover:bg-blue-500/10 transition"
                title="Edit simulated transfer value"
              >
                <Edit3 className="w-3 h-3" /> Edit
              </button>
            )}
          </div>

          {isEditing ? (
            <div className="mt-2 flex items-center gap-2">
              <span className="text-sm font-bold text-[var(--color-text-secondary)]">₹</span>
              <input
                type="number"
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                className="flex-1 px-2.5 py-1 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-sm font-bold font-mono text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="2500000"
                autoFocus
              />
              <button
                onClick={handleSaveAmount}
                className="p-1.5 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition cursor-pointer"
                title="Save"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => { setIsEditing(false); setInputVal(String(transactionValue)); }}
                className="p-1.5 rounded-lg bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-alt)] border border-[var(--color-border)] transition cursor-pointer"
                title="Cancel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="mt-1 flex items-baseline justify-between gap-2 flex-wrap">
              <span className="text-xl font-black tracking-tight text-[var(--color-text-primary)]">
                {transactionValue > 0 ? (
                  `₹ ${transactionValue.toLocaleString('en-IN')}`
                ) : (
                  <span className="text-sm font-bold text-[var(--color-text-secondary)]">
                    ₹ 0 <span className="text-[10px] font-normal">(Inquiry Only • No Wire)</span>
                  </span>
                )}
              </span>
              {transactionValue >= 1000000 && (
                <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md whitespace-nowrap">
                  Dual-Control Required
                </span>
              )}
            </div>
          )}
        </div>

        {/* Dedicated Row: Policy Advisory */}
        <div className="flex items-center justify-between gap-3 pt-1 border-t border-[var(--color-border)]/60">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)] shrink-0">
            Policy Advisory
          </span>
          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap ${
            recommendation.includes('BLOCK') 
              ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30' 
              : recommendation.includes('VERIFY') || recommendation.includes('STEP_UP')
              ? 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
              : 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
          }`}>
            {recommendation}
          </span>
        </div>

        {/* Dedicated Row: Verification Gate */}
        <div className="flex items-center justify-between gap-3 pt-1 border-t border-[var(--color-border)]/60">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)] shrink-0">
            Verification Gate
          </span>
          <div>
            {verificationStatus === 'VERIFIED_LEGITIMATE' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> OOB Verified
              </span>
            )}
            {verificationStatus === 'VERIFIED_FRAUD' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-500 bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-md whitespace-nowrap">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> Fraud Confirmed
              </span>
            )}
            {verificationStatus === 'PENDING_OOB' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-md animate-pulse whitespace-nowrap">
                <PhoneCall className="w-3.5 h-3.5 shrink-0" /> Dial-Back Pending
              </span>
            )}
            {verificationStatus === 'UNVERIFIED' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] bg-[var(--color-surface)] px-2.5 py-1 rounded-md border border-[var(--color-border)] whitespace-nowrap">
                <Lock className="w-3.5 h-3.5 shrink-0" /> Unverified
              </span>
            )}
            {verificationStatus === 'OVERRIDDEN' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-500 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-md whitespace-nowrap">
                Manual Override
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Mandatory Authorization Controls (PRD §19) */}
      <div className="space-y-2 pt-1">
        <button
          onClick={onVerify}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-all cursor-pointer"
        >
          <UserCheck className="w-4 h-4" />
          Independent Caller Verification
        </button>
        
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onApprove}
            disabled={isBlocked}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isBlocked
                ? 'opacity-40 cursor-not-allowed bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)]'
                : isCritical && verificationStatus !== 'VERIFIED_LEGITIMATE'
                  ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
            }`}
            title={isCritical && verificationStatus !== 'VERIFIED_LEGITIMATE' ? 'Security Interlock: Verification required' : 'Authorize transfer'}
          >
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">{isCritical && verificationStatus !== 'VERIFIED_LEGITIMATE' ? 'Override' : 'Authorize'}</span>
          </button>

          <button
            onClick={onReject}
            disabled={isBlocked}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 transition-all cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span className="truncate">Permanent Block</span>
          </button>
        </div>

        {isCritical && !isBlocked && (
          <p className="text-[10px] text-amber-500 flex items-start gap-1 pt-1 leading-normal">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>Security Interlock Active: High-value transfers cannot proceed without secondary channel verification or documented operator override.</span>
          </p>
        )}
      </div>
    </div>
  );
};
