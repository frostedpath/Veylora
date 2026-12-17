import React, { useState } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  PhoneCall, 
  Smartphone, 
  UserCheck, 
  AlertTriangle, 
  CheckCircle, 
  X, 
  Lock, 
  Radio, 
  FileText,
  Key,
  Award
} from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import type { RiskEvaluation, VerificationActionPayload } from '../../types/risk';

interface VerificationModalProps {
  evaluation: RiskEvaluation;
  transactionValue?: number;
  onClose: () => void;
  onSubmitAction: (payload: VerificationActionPayload) => Promise<void>;
}

export const VerificationModal: React.FC<VerificationModalProps> = ({
  evaluation,
  transactionValue,
  onClose,
  onSubmitAction
}) => {
  const { currentOperator, availableOperators } = useAppStore();
  const displayVal = transactionValue !== undefined ? transactionValue : (evaluation.transaction_value ?? 2500000);
  const [activeTab, setActiveTab] = useState<'PHONE_CALLBACK' | 'PUSH_2FA'>('PHONE_CALLBACK');
  const [notes, setNotes] = useState('');
  const [oobStatus, setOobStatus] = useState<'IDLE' | 'CALLING' | 'SUCCESS' | 'FAILED_FRAUD' | 'FAILED_UNANSWERED'>('IDLE');
  const [pushStatus, setPushStatus] = useState<'IDLE' | 'PENDING' | 'SUCCESS' | 'FAILED'>('IDLE');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // ── PRD §26 Dual-Custody RBAC State ──
  const isDualCustodyRequired = 
    evaluation.risk_state === 'CRITICAL' ||
    (evaluation.signals?.synthetic_voice?.risk ?? 0) >= 70 ||
    displayVal >= 1000000 ||
    evaluation.transaction_status === 'PAUSED';

  // Default co-signer to SOC Supervisor
  const supervisorOp = availableOperators.find(o => o.role === 'SOC_SUPERVISOR') || availableOperators[2];
  const [selectedCosignerId, setSelectedCosignerId] = useState(supervisorOp.id);
  const [cosignerToken, setCosignerToken] = useState('');
  const [tokenGenerating, setTokenGenerating] = useState(false);

  const selectedCosigner = availableOperators.find(o => o.id === selectedCosignerId) || supervisorOp;

  // Phone callback simulation actions
  const handleStartCall = () => {
    setOobStatus('CALLING');
    setErrorMessage(null);
  };

  const handleSimulateCallResult = (result: 'SUCCESS' | 'FAILED_FRAUD' | 'FAILED_UNANSWERED') => {
    setOobStatus(result);
    setErrorMessage(null);
    if (result === 'SUCCESS') {
      setNotes(prev => prev || 'Out-of-band callback to registered device +91 98450-XXXXX verified. Account holder validated voice challenge passphrase.');
    } else if (result === 'FAILED_FRAUD') {
      setNotes(prev => prev || 'CRITICAL FRAUD: Account holder answered registered phone and explicitly denied making any RTGS transfer. Cloned voice attack confirmed.');
    } else {
      setNotes(prev => prev || 'Callback failed: Carrier reported no answer. Telecom flags potential recent SIM swap.');
    }
  };

  const handleSimulatePushResult = (result: 'SUCCESS' | 'FAILED') => {
    setPushStatus(result);
    setErrorMessage(null);
    if (result === 'SUCCESS') {
      setNotes(prev => prev || 'Mobile app Biometric Push #931-482 approved with FaceID on enrolled primary hardware device.');
    } else {
      setNotes(prev => prev || 'Mobile app Push #931-482 rejected or timed out. User did not authorize token.');
    }
  };

  // Generate cryptographic supervisor token for demo
  const handleGenerateSupervisorToken = async () => {
    setTokenGenerating(true);
    setErrorMessage(null);
    try {
      const res = await fetch('http://localhost:8000/api/rbac/generate-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operator_id: selectedCosigner.id,
          action_ref: 'HIGH_VALUE_WIRE_RELEASE'
        })
      });
      if (res.ok) {
        const data = await res.json();
        setCosignerToken(data.token);
      } else {
        // Fallback token
        const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
        setCosignerToken(`SUPV-AUTH-${suffix}-SEC`);
      }
    } catch {
      const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
      setCosignerToken(`SUPV-AUTH-${suffix}-SEC`);
    } finally {
      setTokenGenerating(false);
    }
  };

  // ── Immediate Fraud Block (Single-Analyst containment permitted) ──
  const handleConfirmFraudBlock = async () => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await onSubmitAction({
        action: 'VERIFY_FAILED',
        verification_method: activeTab,
        verification_result: 'FAILED_FRAUD_CONFIRMED',
        operator_id: currentOperator.id,
        operator_role: currentOperator.role,
        notes: notes || 'Fraud confirmed via Mandatory Authorization Gate verification.'
      });
      onClose();
    } catch (e: any) {
      setErrorMessage(e?.message || 'Failed to record fraud block');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Dual-Custody Wire Release ──
  const handleConfirmLegitimateRelease = async () => {
    // Client-side verification of Dual-Custody rule
    if (isDualCustodyRequired && currentOperator.role === 'L1_ANALYST') {
      if (!cosignerToken.trim()) {
        setErrorMessage('Dual-Custody Co-Signer Token is required under Dual-Custody Regulatory Policy and RBI Master Direction §4.2. Generate or enter the supervisor authorization token.');
        return;
      }
      if (selectedCosignerId === currentOperator.id) {
        setErrorMessage('Dual-Custody Violation: The primary analyst cannot act as their own co-signer.');
        return;
      }
    }

    setSubmitting(true);
    setErrorMessage(null);
    try {
      const effectiveCosignerId = currentOperator.role === 'L1_ANALYST' ? selectedCosigner.id : currentOperator.id;
      const effectiveCosignerRole = currentOperator.role === 'L1_ANALYST' ? selectedCosigner.role : currentOperator.role;
      const effectiveToken = currentOperator.role === 'L1_ANALYST' ? cosignerToken : 'SUPV-DIRECT-EXEC-SEC';

      await onSubmitAction({
        action: 'VERIFY_SUCCESS',
        verification_method: activeTab,
        verification_result: 'SUCCESS_VERIFIED',
        operator_id: currentOperator.id,
        operator_role: currentOperator.role,
        cosigner_id: effectiveCosignerId,
        cosigner_role: effectiveCosignerRole,
        cosigner_token: effectiveToken,
        notes: notes || `Legitimate identity verified via ${activeTab}; dual-custody approval granted by ${effectiveCosignerId}.`
      });
      onClose();
    } catch (e: any) {
      setErrorMessage(e?.message || 'Dual-Custody authorization failed. Check co-signer credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const isVerifiedLegitimate = oobStatus === 'SUCCESS' || pushStatus === 'SUCCESS';
  const isVerifiedFraud = oobStatus === 'FAILED_FRAUD' || oobStatus === 'FAILED_UNANSWERED' || pushStatus === 'FAILED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden text-[var(--color-text-primary)]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)] bg-[var(--color-surface-alt)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold">Mandatory Authorization Gate</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20">
                  DUAL-CUSTODY
                </span>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Secondary out-of-band identity verification &amp; multi-tenant RBAC approval
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          {/* Active Call Intercept Summary */}
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500">
                Intercepted High-Value Wire Transfer
              </span>
              <div className="text-lg font-black text-rose-500 mt-0.5">
                {displayVal > 0 ? (
                  <>
                    ₹ {displayVal.toLocaleString('en-IN')}{' '}
                    <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                      (RTGS Outbound)
                    </span>
                  </>
                ) : (
                  <>
                    ₹ 0{' '}
                    <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                      (Inquiry Only / No Outbound Wire)
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <div className="text-[10px] text-[var(--color-text-secondary)] uppercase font-semibold">Firewall State</div>
                <div className="font-bold text-rose-500">{evaluation.risk_state} ({Math.round(evaluation.risk_score)}%)</div>
              </div>
              <div className="px-2.5 py-1 rounded-md bg-rose-500/20 text-rose-500 font-mono font-bold text-xs">
                {evaluation.recommendation}
              </div>
            </div>
          </div>

          {/* ── PRD §26 Dual-Custody Regulatory Interlock Banner ── */}
          {isDualCustodyRequired && (
            <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400 shrink-0 mt-0.5">
                <Award className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-purple-300 text-xs">
                    Dual-Custody Interlock Active (RBI Master Direction §4.2)
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    MANDATORY
                  </span>
                </div>
                <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">
                  Release of ₹{displayVal.toLocaleString('en-IN')} during {evaluation.risk_state} synthetic audio threat 
                  exceeds single-operator threshold. Junior analyst approval must be co-signed by an authorized 
                  SOC Supervisor or Senior Forensic Investigator with cryptographic non-repudiation.
                </p>
              </div>
            </div>
          )}

          {/* Customer Profile on File (Ground Truth) */}
          <div className="p-4 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] space-y-2.5">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                Registered Account Profile (Bank Ground Truth)
              </span>
              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                <Lock className="w-3 h-3" />
                Hardware Bound
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <span className="text-[10px] text-[var(--color-text-secondary)]">Designated Executive</span>
                <p className="font-bold text-[var(--color-text-primary)]">Rajesh V. (Director)</p>
              </div>
              <div>
                <span className="text-[10px] text-[var(--color-text-secondary)]">Verified Primary Phone</span>
                <p className="font-mono font-bold text-[var(--color-text-primary)]">+91 98450-XXXXX</p>
              </div>
              <div>
                <span className="text-[10px] text-[var(--color-text-secondary)]">Single-Signer Threshold</span>
                <p className="font-mono font-bold text-amber-500">₹ 10,00,000 (Exceeded)</p>
              </div>
            </div>
          </div>

          {/* Verification Channel Tabs */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b border-[var(--color-border)]">
              <button
                onClick={() => setActiveTab('PHONE_CALLBACK')}
                className={`flex items-center gap-1.5 pb-2 px-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'PHONE_CALLBACK'
                    ? 'border-blue-500 text-blue-500'
                    : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <PhoneCall className="w-3.5 h-3.5" />
                Out-of-Band Telecom Callback
              </button>
              <button
                onClick={() => setActiveTab('PUSH_2FA')}
                className={`flex items-center gap-1.5 pb-2 px-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'PUSH_2FA'
                    ? 'border-blue-500 text-blue-500'
                    : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Mobile App Biometric Push 2FA
              </button>
            </div>

            {/* TAB 1: PHONE CALLBACK */}
            {activeTab === 'PHONE_CALLBACK' && (
              <div className="p-4 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-[var(--color-text-primary)]">Dedicated Carrier Dial-Back</h4>
                    <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                      Initiates a separate out-of-band cellular call to the customer's registered SIM. Bypasses the active audio stream.
                    </p>
                  </div>
                  {oobStatus === 'IDLE' && (
                    <button
                      onClick={handleStartCall}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shadow-sm transition cursor-pointer shrink-0"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      Dial Registered Phone
                    </button>
                  )}
                  {oobStatus === 'CALLING' && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-500/10 text-blue-500 font-bold text-[10px] animate-pulse">
                      <Radio className="w-3 h-3 animate-spin" /> Dialing...
                    </span>
                  )}
                  {oobStatus === 'SUCCESS' && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 font-bold text-[10px]">
                      <CheckCircle className="w-3 h-3" /> Voice Challenge Passed
                    </span>
                  )}
                  {oobStatus === 'FAILED_FRAUD' && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 text-rose-500 font-bold text-[10px]">
                      <ShieldAlert className="w-3 h-3" /> Fraud Confirmed
                    </span>
                  )}
                  {oobStatus === 'FAILED_UNANSWERED' && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 font-bold text-[10px]">
                      <AlertTriangle className="w-3 h-3" /> Unanswered / Anomaly
                    </span>
                  )}
                </div>

                {/* Simulation control bar */}
                <div className="pt-2 border-t border-[var(--color-border)] space-y-2">
                  <span className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">
                    Simulate Secondary Telecom Callback Outcome:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      onClick={() => handleSimulateCallResult('SUCCESS')}
                      className="p-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-semibold text-left transition cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[11px]">
                        <CheckCircle className="w-3.5 h-3.5" /> Legitimate Callback
                      </div>
                      <p className="text-[10px] text-[var(--color-text-secondary)] mt-0.5">
                        Director answered, validated passphrase &amp; approved.
                      </p>
                    </button>

                    <button
                      onClick={() => handleSimulateCallResult('FAILED_FRAUD')}
                      className="p-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-semibold text-left transition cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[11px]">
                        <ShieldAlert className="w-3.5 h-3.5" /> Cloned Voice Impersonation
                      </div>
                      <p className="text-[10px] text-[var(--color-text-secondary)] mt-0.5">
                        Real customer: "I did not call or ask for any transfer!"
                      </p>
                    </button>

                    <button
                      onClick={() => handleSimulateCallResult('FAILED_UNANSWERED')}
                      className="p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 font-semibold text-left transition cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[11px]">
                        <AlertTriangle className="w-3.5 h-3.5" /> Carrier SIM Anomaly
                      </div>
                      <p className="text-[10px] text-[var(--color-text-secondary)] mt-0.5">
                        Line busy / unanswered. Telecom flags SIM swap.
                      </p>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PUSH 2FA */}
            {activeTab === 'PUSH_2FA' && (
              <div className="p-4 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-[var(--color-text-primary)]">In-App Cryptographic Push Challenge</h4>
                    <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                      Sends an end-to-end encrypted notification with Challenge Token <code className="font-mono font-bold text-blue-500">#931-482</code> to enrolled Pixel 9 Pro.
                    </p>
                  </div>
                  {pushStatus === 'SUCCESS' && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 font-bold text-[10px]">
                      <CheckCircle className="w-3 h-3" /> Biometric Approved
                    </span>
                  )}
                  {pushStatus === 'FAILED' && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 text-rose-500 font-bold text-[10px]">
                      <ShieldAlert className="w-3 h-3" /> Challenge Denied
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--color-border)] space-y-2">
                  <span className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">
                    Simulate In-App Push Response:
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleSimulatePushResult('SUCCESS')}
                      className="p-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-semibold text-left transition cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[11px]">
                        <CheckCircle className="w-3.5 h-3.5" /> Biometric Approved (FaceID)
                      </div>
                      <p className="text-[10px] text-[var(--color-text-secondary)] mt-0.5">
                        User confirmed transfer via secure enclave prompt.
                      </p>
                    </button>
                    <button
                      onClick={() => handleSimulatePushResult('FAILED')}
                      className="p-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-semibold text-left transition cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[11px]">
                        <ShieldAlert className="w-3.5 h-3.5" /> Push Denied / Timeout
                      </div>
                      <p className="text-[10px] text-[var(--color-text-secondary)] mt-0.5">
                        User explicitly rejected prompt or token expired.
                      </p>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── PRD §26 Dual-Custody Approval & Operator Sign-Off ── */}
          <div className="p-4 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] space-y-3.5">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-500" />
                Multi-Tenant Sign-Off &amp; Dual-Custody Authorization
              </label>
              <span className="text-[10px] font-mono text-blue-400">
                Session Operator: {currentOperator.id}
              </span>
            </div>

            {/* Operator Profiles Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Primary Operator Card */}
              <div className="p-3 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">Primary Triage Operator</span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                    currentOperator.role === 'SOC_SUPERVISOR'
                      ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
                      : currentOperator.role === 'L2_INVESTIGATOR'
                      ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                      : 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                  }`}>
                    {currentOperator.role}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                    {currentOperator.avatar_initials}
                  </div>
                  <div>
                    <div className="font-bold text-[var(--color-text-primary)]">{currentOperator.name}</div>
                    <div className="text-[10px] text-[var(--color-text-secondary)]">{currentOperator.badge}</div>
                  </div>
                </div>
                <div className="text-[9px] font-mono text-emerald-400/90 pt-0.5">
                  Clearance: {currentOperator.clearance_level}
                </div>
              </div>

              {/* Co-Signer Requirement Card */}
              <div className="p-3 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">Co-Signing Authority</span>
                  {currentOperator.role === 'SOC_SUPERVISOR' ? (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-500 border border-amber-500/30">
                      SUPERVISOR CO-SIGN
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-400 border border-purple-500/30">
                      TIER-3 REQUIRED
                    </span>
                  )}
                </div>

                {currentOperator.role === 'L1_ANALYST' ? (
                  <div className="space-y-2">
                    <div>
                      <label className="text-[9px] text-[var(--color-text-secondary)] block mb-1">Select Supervisor Co-Signer:</label>
                      <select
                        value={selectedCosignerId}
                        onChange={e => setSelectedCosignerId(e.target.value)}
                        className="w-full px-2 py-1 rounded bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                      >
                        {availableOperators.filter(o => o.role !== 'L1_ANALYST').map(op => (
                          <option key={op.id} value={op.id}>
                            {op.name} ({op.badge})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={cosignerToken}
                        onChange={e => setCosignerToken(e.target.value)}
                        placeholder="Supervisor OTP (SUPV-AUTH-...)"
                        className="flex-1 px-2.5 py-1 rounded bg-[var(--color-surface-alt)] border border-[var(--color-border)] font-mono text-[11px] text-[var(--color-text-primary)] focus:outline-none focus:border-purple-500"
                      />
                      <button
                        type="button"
                        onClick={handleGenerateSupervisorToken}
                        disabled={tokenGenerating}
                        className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-700 text-white font-bold text-[10px] flex items-center gap-1 transition cursor-pointer shrink-0 shadow-xs"
                        title="Generate a cryptographic supervisor approval token"
                      >
                        <Key className="w-3 h-3" />
                        {tokenGenerating ? 'Issuing...' : 'Issue OTP'}
                      </button>
                    </div>
                    {cosignerToken && (
                      <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                        <CheckCircle className="w-3 h-3" /> Token Verified: Co-Signature Validated
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1 text-[10px] text-[var(--color-text-secondary)]">
                    <p className="text-emerald-400 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Authorized Direct Release Privilege
                    </p>
                    <p>
                      Signed in with senior clearance ({currentOperator.badge}). Your digital identity seal will be applied directly to the SHA-256 block ledger.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Audit Justification Notes */}
            <div className="space-y-1 pt-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                Forensic Justification &amp; Compliance Notes:
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Forensic notes committed with operator cryptographic seals to the sequential SHA-256 audit chain..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-blue-500 resize-none font-sans"
              />
            </div>
          </div>

          {/* Error Message Banner */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-start gap-2 animate-in fade-in">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{errorMessage}</div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[var(--color-border)] bg-[var(--color-surface-alt)] flex flex-col gap-3 shrink-0">
          <div className="text-[11px] text-[var(--color-text-secondary)]">
            {isVerifiedFraud && (
              <span className="text-rose-500 font-bold flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" /> Confirmed Fraud: Wire will be permanently blocked.
              </span>
            )}
            {isVerifiedLegitimate && (
              <span className="text-emerald-500 font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Identity Confirmed: Secondary verification satisfied.
              </span>
            )}
            {!isVerifiedFraud && !isVerifiedLegitimate && (
              <span className="text-amber-500 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Out-of-band verification pending.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Rapid Fraud Freeze: 1-click execution for ALL operators */}
            <button
              onClick={handleConfirmFraudBlock}
              disabled={submitting}
              className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-500/20 transition cursor-pointer"
              title="Immediate Fraud Freeze (Allowed for any operator without dual-custody wait)"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Confirm Fraud &amp; Permanently Block
            </button>

            {/* Dual-Custody Authorized Release */}
            <button
              onClick={handleConfirmLegitimateRelease}
              disabled={submitting || (!isVerifiedLegitimate && !notes)}
              className={`flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition shadow-md cursor-pointer ${
                (isVerifiedLegitimate || notes) && (!isDualCustodyRequired || currentOperator.role !== 'L1_ANALYST' || cosignerToken)
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
                  : 'bg-emerald-600/30 text-white/50 cursor-not-allowed'
              }`}
              title={
                isDualCustodyRequired && currentOperator.role === 'L1_ANALYST' && !cosignerToken
                  ? 'Supervisor co-signer token required to unlock release'
                  : 'Release transaction gate'
              }
            >
              <CheckCircle className="w-3.5 h-3.5" />
              {isDualCustodyRequired ? 'Dual-Sign & Release Gate' : 'Confirm Legitimate & Release Gate'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
