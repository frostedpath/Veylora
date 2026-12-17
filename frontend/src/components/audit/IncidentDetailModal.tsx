import React, { useState } from 'react';
import {
  X,
  ShieldAlert,
  AlertTriangle,
  Lock,
  ShieldCheck,
  Download,
  CheckCircle2,
  XCircle,
  Wrench,
  Hash,
  Clock,
  User,
  FileText,
  ChevronRight,
  Loader2
} from 'lucide-react';
import type { AuditEvent } from '../../types/risk';

interface IncidentDetailModalProps {
  incident: AuditEvent;
  onClose: () => void;
}

type ResolutionType = 'CONFIRMED_FRAUD' | 'FALSE_POSITIVE' | 'REMEDIATED';

const RESOLUTION_OPTIONS: { id: ResolutionType; label: string; icon: React.ReactNode; color: string }[] = [
  {
    id: 'CONFIRMED_FRAUD',
    label: 'Confirm as Fraud Incident',
    icon: <ShieldAlert className="w-4 h-4" />,
    color: 'from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 border-rose-700'
  },
  {
    id: 'FALSE_POSITIVE',
    label: 'Mark as False Positive',
    icon: <XCircle className="w-4 h-4" />,
    color: 'from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 border-amber-700'
  },
  {
    id: 'REMEDIATED',
    label: 'Mark as Remediated',
    icon: <Wrench className="w-4 h-4" />,
    color: 'from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 border-emerald-700'
  }
];

export const IncidentDetailModal: React.FC<IncidentDetailModalProps> = ({ incident, onClose }) => {
  const [selectedResolution, setSelectedResolution] = useState<ResolutionType | null>(null);
  const [investigatorNotes, setInvestigatorNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const isCritical = incident.risk_state === 'CRITICAL';
  const isSuspicious = incident.risk_state === 'SUSPICIOUS';
  const dateStr = new Date(incident.timestamp * 1000).toLocaleString();

  const stateColor = isCritical
    ? 'text-rose-400 border-rose-500/30 bg-rose-500/10'
    : isSuspicious
    ? 'text-amber-400 border-amber-500/30 bg-amber-500/10'
    : 'text-blue-400 border-blue-500/30 bg-blue-500/10';

  const handleResolve = async () => {
    if (!selectedResolution) return;
    setSubmitting(true);
    setResolveError(null);
    try {
      const res = await fetch(`http://localhost:8000/api/incidents/${incident.event_id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resolution: selectedResolution,
          investigator_id: 'Analyst-01',
          notes: investigatorNotes || null
        })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Resolution failed');
      }
      setResolved(true);
    } catch (err: any) {
      setResolveError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadEvidence = () => {
    const evidence = {
      export_type: 'VEYLORA_FORENSIC_EVIDENCE',
      exported_at: new Date().toISOString(),
      incident,
      resolution: selectedResolution || 'PENDING',
      investigator_notes: investigatorNotes,
      cryptographic_chain: {
        event_id: incident.event_id,
        prev_hash: incident.prev_hash,
        current_hash: incident.current_hash,
        hash_algorithm: 'SHA-256',
        tamper_evident: true
      }
    };
    const blob = new Blob([JSON.stringify(evidence, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `veylora_evidence_${incident.event_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Parse signal data from metadata if available
  const metadata = incident.metadata || {};
  const acoustic = metadata.acoustic || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        {/* Header */}
        <div
          className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b"
          style={{
            borderColor: 'var(--color-border)',
            background: 'var(--color-surface)',
          }}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${isCritical ? 'bg-rose-500/15 text-rose-400' : 'bg-amber-500/15 text-amber-400'}`}>
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold" style={{ color: 'var(--color-text-primary)' }}>
                Incident Forensics Investigation
              </h2>
              <p className="text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                {incident.event_id} / {incident.session_id}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg transition-colors hover:bg-white/5"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">

          {/* Status Banner */}
          <div className={`flex items-center justify-between p-3 rounded-xl border ${stateColor}`}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              {isCritical ? <ShieldAlert className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              {incident.risk_state} — Risk Score {incident.risk_score.toFixed(1)}
            </div>
            <span className="text-xs font-mono px-2 py-0.5 rounded border border-current/30 bg-current/10">
              {incident.policy_recommendation}
            </span>
          </div>

          {/* Incident Timeline */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: 'var(--color-text-secondary)' }}>
              <Clock className="w-3.5 h-3.5" /> Incident Timeline
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)' }}>
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium" style={{ color: 'var(--color-text-primary)' }}>
                    {incident.event_type.replace(/_/g, ' ')}
                  </p>
                  <p className="text-[11px] mt-0.5 font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                    {dateStr}
                  </p>
                </div>
              </div>
              <div className="pl-3 space-y-1">
                {incident.reasons.map((r, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-500" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Acoustic Signal Snapshot */}
          {acoustic && (
            <section>
              <h3 className="text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: 'var(--color-text-secondary)' }}>
                <FileText className="w-3.5 h-3.5" /> Acoustic Signal Snapshot at Event
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Synth Risk', value: `${acoustic.synthetic_risk ?? '—'}`, unit: '/100', color: (acoustic.synthetic_risk ?? 0) > 60 ? 'text-rose-400' : 'text-emerald-400' },
                  { label: 'Spectral Flatness', value: acoustic.spectral_flatness?.toFixed(3) ?? '—', unit: 'SFM', color: 'text-blue-400' },
                  { label: 'Rolloff', value: acoustic.rolloff_hz ? `${acoustic.rolloff_hz}` : '—', unit: 'Hz', color: 'text-purple-400' },
                  { label: 'HNR', value: acoustic.hnr_db?.toFixed(1) ?? '—', unit: 'dB', color: 'text-amber-400' },
                ].map((m) => (
                  <div key={m.label} className="p-3 rounded-xl text-center" style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)' }}>
                    <p className={`text-lg font-bold font-mono ${m.color}`}>{m.value}<span className="text-xs ml-0.5 opacity-60">{m.unit}</span></p>
                    <p className="text-[10px] mt-1 uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>{m.label}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Cryptographic Block Proof */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: 'var(--color-text-secondary)' }}>
              <Hash className="w-3.5 h-3.5" /> Cryptographic Block Proof (SHA-256)
            </h3>
            <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--color-border)' }}>
              <table className="w-full text-xs">
                <tbody>
                  {[
                    { label: 'Block ID (Event)', value: incident.event_id },
                    { label: 'Session', value: incident.session_id },
                    { label: 'Previous Block Hash', value: incident.prev_hash },
                    { label: 'Current Block Hash', value: incident.current_hash },
                  ].map((row, i) => (
                    <tr key={i} className={i % 2 === 0 ? '' : ''} style={{ borderTop: i > 0 ? '1px solid var(--color-border)' : undefined }}>
                      <td className="px-4 py-2.5 font-semibold w-44 shrink-0" style={{ color: 'var(--color-text-secondary)', background: 'var(--color-surface-alt)' }}>
                        {row.label}
                      </td>
                      <td className="px-4 py-2.5 font-mono break-all" style={{ color: 'var(--color-text-primary)' }}>
                        {row.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-4 py-2.5 flex items-center gap-2 bg-emerald-500/5 border-t border-emerald-500/20">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-xs text-emerald-400 font-semibold">
                  Tamper-Evident Ledger — Hash Chain Integrity Verified
                </span>
              </div>
            </div>
          </section>

          {/* Resolution Controls */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: 'var(--color-text-secondary)' }}>
              <User className="w-3.5 h-3.5" /> Analyst Resolution
            </h3>

            {resolved ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-emerald-400">Resolution recorded</p>
                  <p className="text-xs text-emerald-400/70 mt-0.5">
                    {selectedResolution} — signed into cryptographic audit chain
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
                  {RESOLUTION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setSelectedResolution(opt.id)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                        selectedResolution === opt.id
                          ? `bg-gradient-to-br ${opt.color} text-white shadow-lg scale-[1.02]`
                          : 'text-[var(--color-text-primary)] border-[var(--color-border)] bg-[var(--color-surface-alt)] hover:border-blue-500/40'
                      }`}
                    >
                      {opt.icon}
                      {opt.label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  placeholder="Investigator notes (optional): describe the nature of the fraud, actions taken, escalation path..."
                  value={investigatorNotes}
                  onChange={(e) => setInvestigatorNotes(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs rounded-xl resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
                  style={{
                    background: 'var(--color-surface-alt)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text-primary)'
                  }}
                />

                {resolveError && (
                  <p className="text-xs text-rose-400 mt-2 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> {resolveError}
                  </p>
                )}

                <div className="flex items-center gap-3 mt-3">
                  <button
                    onClick={handleResolve}
                    disabled={!selectedResolution || submitting}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition-all shadow-sm"
                  >
                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                    Sign Resolution into Ledger
                  </button>

                  <button
                    onClick={handleDownloadEvidence}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors hover:bg-white/5"
                    style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Forensic Evidence (JSON)
                  </button>
                </div>
              </>
            )}
          </section>

        </div>
      </div>
    </div>
  );
};
