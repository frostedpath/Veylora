import React, { useState, useEffect } from 'react';
import type { AuditEvent, AuditVerificationResult } from '../../types/risk';
import { ShieldCheck, ShieldAlert, AlertTriangle, RefreshCw, Terminal, Download, Printer, Award } from 'lucide-react';
import { ComplianceCertificateModal, type ComplianceCertificateData } from './ComplianceCertificateModal';

export const AuditLedgerView: React.FC = () => {
  const [events, setEvents]           = useState<AuditEvent[]>([]);
  const [verification, setVerification] = useState<AuditVerificationResult | null>(null);
  const [loading, setLoading]         = useState<boolean>(false);
  const [tamperSuccess, setTamperSuccess] = useState<string | null>(null);
  const [certificateData, setCertificateData] = useState<ComplianceCertificateData | null>(null);
  const [certLoading, setCertLoading] = useState<boolean>(false);

  const handleOpenCertificate = async () => {
    setCertLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/audit/compliance-certificate');
      if (res.ok) {
        const data = await res.json();
        setCertificateData(data);
      }
    } catch (e) {
      console.error('Failed to load compliance certificate', e);
    } finally {
      setCertLoading(false);
    }
  };

  const fetchAuditData = async () => {
    setLoading(true);
    try {
      const [eventsRes, verifyRes] = await Promise.all([
        fetch('http://localhost:8000/audit/events'),
        fetch('http://localhost:8000/audit/verify')
      ]);
      if (eventsRes.ok && verifyRes.ok) {
        setEvents(await eventsRes.json());
        setVerification(await verifyRes.json());
      }
    } catch (e) {
      console.error('Failed to load audit ledger data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAuditData(); }, []);

  const handleTamperTest = async () => {
    try {
      const res = await fetch('http://localhost:8000/audit/tamper-test', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setTamperSuccess(`Deliberately modified event: ${data.tampered_event_id}`);
        fetchAuditData();
      }
    } catch (e) {
      console.error('Failed to run tamper demonstration', e);
    }
  };

  const handleRestoreChain = async () => {
    try {
      const res = await fetch('http://localhost:8000/audit/restore', { method: 'POST' });
      if (res.ok) {
        setTamperSuccess(null);
        fetchAuditData();
      }
    } catch (e) {
      console.error('Failed to restore audit chain', e);
    }
  };

  // ── Export: JSON ──
  const handleExportJSON = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      chain_valid: verification?.is_valid ?? null,
      total_blocks: events.length,
      events
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `veylora-audit-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Export: Print / PDF ──
  const handlePrint = () => window.print();

  return (
    <div className="space-y-6">
      {/* Verification Summary Banner */}
      <div className={`p-6 rounded-2xl border transition-all ${
        verification?.is_valid
          ? 'bg-emerald-500/10 border-emerald-500/30'
          : 'bg-rose-500/10 border-rose-500/30'
      }`}>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-xl ${verification?.is_valid ? 'bg-emerald-500/20 text-emerald-500' : 'bg-rose-500/20 text-rose-500'}`}>
              {verification?.is_valid
                ? <ShieldCheck className="w-8 h-8" />
                : <ShieldAlert className="w-8 h-8 animate-bounce" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
                  {verification?.is_valid
                    ? 'Audit Ledger Cryptographically Intact'
                    : 'SECURITY ALERT: Audit Chain Tampering Detected!'}
                </h2>
                <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                  verification?.is_valid ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                }`}>
                  {verification?.is_valid ? 'VALID CHAIN' : 'CORRUPTED'}
                </span>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                {verification?.is_valid
                  ? 'All sequential SHA-256 block hashes strictly resolve to their antecedent digests.'
                  : `Hash discontinuity detected at block: ${verification?.tampered_event_id}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={fetchAuditData}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--color-surface)] border border-[var(--color-border)] hover:bg-[var(--color-surface-alt)] transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Verify Chain
            </button>

            {/* ── Compliance Certificate Button ── */}
            <button
              onClick={handleOpenCertificate}
              disabled={certLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-sm shadow-blue-500/20 transition cursor-pointer"
            >
              <Award className={`w-3.5 h-3.5 ${certLoading ? 'animate-spin' : ''}`} />
              View Compliance Certificate
            </button>

            {/* ── New: Export JSON ── */}
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Audit (JSON)
            </button>

            {/* ── New: Print / PDF ── */}
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 transition cursor-pointer print:hidden"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>

            {verification?.is_valid === false && (
              <button
                onClick={handleRestoreChain}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/40 transition cursor-pointer"
                title="Restore ledger integrity by healing tampered blocks"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Heal &amp; Restore Chain
              </button>
            )}

            <button
              onClick={handleTamperTest}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 border border-rose-500/30 transition cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Simulate Block Tampering
            </button>
          </div>
        </div>

        {tamperSuccess && (
          <div className="mt-3 text-xs font-semibold text-rose-500 flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5" />
            {tamperSuccess} (Chain verification failed as expected)
          </div>
        )}
      </div>

      {/* Events Table */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm overflow-hidden print:shadow-none">
        <div className="p-4 border-b border-[var(--color-border)] bg-[var(--color-surface-alt)] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">Sequential Hash-Chained Audit Trail</h3>
            <p className="text-xs text-[var(--color-text-secondary)]">Immutable decision ledger for judicial &amp; regulatory traceability</p>
          </div>
          <span className="text-xs font-bold text-[var(--color-text-secondary)]">
            Total Blocks: <strong className="text-[var(--color-text-primary)]">{events.length}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[var(--color-text-primary)]">
            <thead className="bg-[var(--color-surface-alt)] border-b border-[var(--color-border)] uppercase text-[10px] text-[var(--color-text-secondary)] font-bold">
              <tr>
                <th className="p-3">Event ID</th>
                <th className="p-3">Type</th>
                <th className="p-3">Score &amp; State</th>
                <th className="p-3">Policy Advisory</th>
                <th className="p-3">Block Hash (SHA-256)</th>
                <th className="p-3">Previous Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[var(--color-text-secondary)]">
                    No security events recorded yet. Run a call demo to generate audit blocks.
                  </td>
                </tr>
              ) : (
                events.map((evt) => {
                  const meta = evt.metadata || {};
                  const dualCustody = meta.dual_custody || meta.verification_details?.dual_custody;
                  const isDualCustody = evt.event_type === 'DUAL_CUSTODY_AUTHORIZATION_GATE' || !!dualCustody;

                  return (
                    <tr key={evt.event_id} className="hover:bg-[var(--color-surface-alt)] transition">
                      <td className="p-3 font-mono font-bold text-blue-500">{evt.event_id}</td>
                      <td className="p-3">
                        <div className="font-semibold text-xs text-[var(--color-text-primary)]">{evt.event_type}</div>
                        {isDualCustody && (
                          <div className="mt-1 flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 max-w-fit">
                            <span>🛡️ Dual-Sign:</span>
                            <span>{dualCustody?.primary_operator?.id || 'L1'} + {dualCustody?.cosigner?.id || 'SUPV'}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          evt.risk_score >= 80 ? 'bg-rose-500/15 text-rose-500' : 'bg-emerald-500/15 text-emerald-500'
                        }`}>
                          {Math.round(evt.risk_score)} ({evt.risk_state})
                        </span>
                      </td>
                      <td className="p-3 font-medium text-[var(--color-text-secondary)]">{evt.policy_recommendation}</td>
                      <td className="p-3 font-mono text-[10px] text-[var(--color-text-secondary)] truncate max-w-[140px]" title={evt.current_hash}>
                        {evt.current_hash.substring(0, 16)}...
                      </td>
                      <td className="p-3 font-mono text-[10px] text-[var(--color-text-secondary)] truncate max-w-[140px]" title={evt.prev_hash}>
                        {evt.prev_hash.substring(0, 16)}...
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Compliance Certificate Modal ── */}
      {certificateData && (
        <ComplianceCertificateModal
          data={certificateData}
          onClose={() => setCertificateData(null)}
        />
      )}
    </div>
  );
};
