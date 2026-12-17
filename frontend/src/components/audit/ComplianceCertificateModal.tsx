import React, { useState } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Download, 
  Printer, 
  Copy, 
  Check, 
  X, 
  FileText, 
  Lock, 
  Award, 
  Hash
} from 'lucide-react';

export interface ComplianceCertificateData {
  certificate_id: string;
  issuing_entity: string;
  issuance_timestamp: number;
  issuance_iso: string;
  security_operation_center: string;
  cryptographic_integrity: {
    chain_status: string;
    is_valid: boolean;
    tampered_event_id: string | null;
    total_blocks_verified: number;
    genesis_block_hash: string;
    tip_block_hash: string;
    hashing_algorithm: string;
    chain_structure: string;
  };
  regulatory_compliance_matrix: Array<{
    statute: string;
    clause: string;
    status: string;
    verification: string;
  }>;
  operational_telemetry: {
    total_events_logged: number;
    critical_threats_intercepted: number;
    suspicious_patterns_flagged: number;
    human_authorization_interventions: number;
    estimated_protected_wire_value_inr: number;
  };
  recent_audit_trail: Array<{
    event_id: string;
    event_type: string;
    timestamp: number;
    risk_score: number;
    risk_state: string;
    policy_recommendation: string;
    current_hash: string;
    prev_hash: string;
  }>;
  digital_seal_sha256: string;
}

interface ComplianceCertificateModalProps {
  data: ComplianceCertificateData;
  onClose: () => void;
}

export const ComplianceCertificateModal: React.FC<ComplianceCertificateModalProps> = ({
  data,
  onClose
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopySeal = () => {
    navigator.clipboard.writeText(data.digital_seal_sha256);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.certificate_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const isValid = data.cryptographic_integrity.is_valid;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-[var(--color-surface)] border-2 border-blue-500/30 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-[var(--color-text-primary)] relative print:border-none print:shadow-none print:max-h-none print:overflow-visible print:p-0"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Control Bar (Hidden when printing) */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface-alt)] print:hidden">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-blue-500/20 text-blue-500 font-bold text-xs">
              <Award className="w-4 h-4 inline mr-1" />
              SOC AUDIT CERTIFICATE
            </span>
            <span className="text-xs font-mono font-bold text-[var(--color-text-secondary)]">
              {data.certificate_id}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] transition cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Certificate Content Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 print:overflow-visible print:p-4 text-xs">
          {/* Certificate Official Header */}
          <div className="text-center pb-6 border-b-2 border-[var(--color-border)] space-y-2 relative">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                <Award className="w-7 h-7" />
              </div>
            </div>
            
            <div className="inline-block px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-blue-500/10 text-blue-500 border border-blue-500/20 mb-1">
              National Cyber Security Defense • SIH 26104
            </div>

            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--color-text-primary)] uppercase">
              Forensic Voice Fraud Audit &amp; Compliance Certificate
            </h1>
            
            <p className="text-xs text-[var(--color-text-secondary)] max-w-2xl mx-auto leading-relaxed">
              Attestation of tamper-evident electronic record chain of custody, real-time voice impersonation defense, and regulatory adherence for digital banking payment infrastructure.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] pt-2 text-[var(--color-text-secondary)] font-mono">
              <span><strong>Certificate ID:</strong> {data.certificate_id}</span>
              <span>•</span>
              <span><strong>Issued:</strong> {new Date(data.issuance_timestamp * 1000).toLocaleString('en-IN')}</span>
              <span>•</span>
              <span><strong>SOC Entity:</strong> {data.security_operation_center}</span>
            </div>
          </div>

          {/* Cryptographic Proof of Integrity Banner */}
          <div className={`p-4 rounded-xl border ${
            isValid 
              ? 'bg-emerald-500/10 border-emerald-500/30' 
              : 'bg-rose-500/10 border-rose-500/30'
          }`}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${isValid ? 'bg-emerald-500/20 text-emerald-500' : 'bg-rose-500/20 text-rose-500'}`}>
                  {isValid ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[var(--color-text-primary)]">
                      {isValid ? 'Cryptographic Hash-Chain Integrity: VERIFIED' : 'Chain Corruption Alert'}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                      isValid ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                    }`}>
                      {data.cryptographic_integrity.chain_status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                    {isValid 
                      ? `All ${data.cryptographic_integrity.total_blocks_verified} sequential SHA-256 blocks strictly resolve to antecedent digests with zero broken pointers.`
                      : `Hash discontinuity detected at event: ${data.cryptographic_integrity.tampered_event_id}`}
                  </p>
                </div>
              </div>

              <div className="text-right font-mono text-[10px] text-[var(--color-text-secondary)]">
                <div>Tip Hash: <strong className="text-blue-500">{data.cryptographic_integrity.tip_block_hash.slice(0, 16)}...</strong></div>
                <div>Genesis: {data.cryptographic_integrity.genesis_block_hash.slice(0, 16)}...</div>
              </div>
            </div>
          </div>

          {/* Operational Metrics & Protected Wire Value */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
              <span className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">Protected Capital</span>
              <p className="text-lg font-black text-emerald-500 mt-0.5">
                ₹ {data.operational_telemetry.estimated_protected_wire_value_inr.toLocaleString('en-IN')}
              </p>
              <span className="text-[9px] text-[var(--color-text-secondary)]">RTGS/NEFT Wires Guarded</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
              <span className="text-[10px] font-bold uppercase text-rose-500">Critical Threats</span>
              <p className="text-lg font-black text-rose-500 mt-0.5">
                {data.operational_telemetry.critical_threats_intercepted}
              </p>
              <span className="text-[9px] text-[var(--color-text-secondary)]">Blocked Attacks</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
              <span className="text-[10px] font-bold uppercase text-blue-500">Human Gate Clearances</span>
              <p className="text-lg font-black text-blue-500 mt-0.5">
                {data.operational_telemetry.human_authorization_interventions}
              </p>
              <span className="text-[9px] text-[var(--color-text-secondary)]">Security Interlocks</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
              <span className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">Total Chain Blocks</span>
              <p className="text-lg font-black text-[var(--color-text-primary)] font-mono mt-0.5">
                {data.cryptographic_integrity.total_blocks_verified}
              </p>
              <span className="text-[9px] text-[var(--color-text-secondary)]">Sequential SHA-256</span>
            </div>
          </div>

          {/* Statutory Compliance Matrix */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-primary)] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-500" />
                Statutory &amp; Regulatory Standards Adherence
              </h3>
              <span className="text-[10px] text-emerald-500 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full">
                All Directives Certified
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {data.regulatory_compliance_matrix.map((item, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-[var(--color-text-primary)]">{item.statute}</span>
                      <span className="text-[10px] font-mono font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.2 rounded border border-emerald-500/20">
                        {item.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--color-text-secondary)] font-medium">
                      {item.clause}
                    </div>
                    <div className="text-[10px] text-[var(--color-text-secondary)] pt-0.5">
                      ✓ {item.verification}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Audit Hash Blocks Excerpt */}
          <div className="space-y-2">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-primary)] flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-blue-500" />
                Sequential Ledger Cryptographic Trail (Excerpt)
              </h3>
              <span className="text-[10px] text-[var(--color-text-secondary)] font-mono">
                Formula: SHA256(BlockData + PrevHash)
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-[var(--color-surface-alt)] uppercase text-[9px] text-[var(--color-text-secondary)] font-bold">
                  <tr>
                    <th className="p-2">Event ID</th>
                    <th className="p-2">Event Type</th>
                    <th className="p-2">Score/State</th>
                    <th className="p-2">Policy Advisory</th>
                    <th className="p-2">Block Digest (SHA-256)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)] font-mono">
                  {data.recent_audit_trail.slice(0, 6).map((evt, i) => (
                    <tr key={i} className="hover:bg-[var(--color-surface-alt)] transition-colors">
                      <td className="p-2 font-bold text-blue-500">{evt.event_id}</td>
                      <td className="p-2 text-[var(--color-text-primary)] font-sans">{evt.event_type}</td>
                      <td className="p-2">
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                          evt.risk_state === 'CRITICAL' ? 'bg-rose-500/10 text-rose-500' : 'bg-amber-500/10 text-amber-500'
                        }`}>
                          {evt.risk_state} ({evt.risk_score}%)
                        </span>
                      </td>
                      <td className="p-2 text-[var(--color-text-secondary)] font-sans">{evt.policy_recommendation}</td>
                      <td className="p-2 text-indigo-400 truncate max-w-[140px]" title={evt.current_hash}>
                        {evt.current_hash.slice(0, 16)}...
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Digital Signature & Admissibility Declaration */}
          <div className="pt-4 border-t-2 border-[var(--color-border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)] flex items-center gap-1">
                <Lock className="w-3 h-3 text-blue-500" />
                Cryptographic Digital Seal
              </span>
              <div className="flex items-center gap-2 font-mono text-[10px] bg-[var(--color-surface-alt)] px-3 py-1 rounded-lg border border-[var(--color-border)]">
                <span className="text-emerald-500 break-all">{data.digital_seal_sha256}</span>
                <button
                  onClick={handleCopySeal}
                  className="p-1 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition cursor-pointer shrink-0"
                  title="Copy SHA-256 Seal"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="text-right sm:self-center">
              <div className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase">Authorized Audit Attestation</div>
              <div className="text-xs font-bold text-[var(--color-text-primary)]">SOC Incident Response Lead</div>
              <div className="text-[10px] text-blue-500 font-mono">ID: CERT-IN-IR-26104</div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[var(--color-border)] bg-[var(--color-surface-alt)] flex items-center justify-between print:hidden">
          <span className="text-[11px] text-[var(--color-text-secondary)]">
            Legally admissible under Section 65B of the Indian Evidence Act, 1872.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[var(--color-surface)] border border-[var(--color-border)] hover:bg-[var(--color-surface-alt)] text-[var(--color-text-primary)] transition cursor-pointer"
          >
            Close Certificate
          </button>
        </div>
      </div>
    </div>
  );
};
