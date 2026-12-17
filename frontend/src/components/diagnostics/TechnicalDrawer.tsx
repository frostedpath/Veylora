import React, { useState } from 'react';
import { useAppStore } from '../../store/appStore';
import { 
  X, 
  Cpu, 
  Activity, 
  Clock, 
  Languages, 
  Layers, 
  Copy, 
  Check, 
  Radio, 
  FileCode,
  ShieldCheck,
  AlertTriangle,
  Repeat,
  ShieldAlert
} from 'lucide-react';

export const TechnicalDrawer: React.FC = () => {
  const { 
    technicalDrawerOpen, 
    setTechnicalDrawerOpen, 
    evaluation, 
    acousticTelemetry,
    transcript 
  } = useAppStore();

  const [copied, setCopied] = useState(false);

  if (!technicalDrawerOpen) return null;

  const telemetry = acousticTelemetry || {
    spectral_flatness: 0.045,
    rolloff_hz: 6500,
    hnr_db: 15.2,
    latency_ms: 112,
    is_speech: false,
    vad_speech_ratio: 0.0
  };

  const handleCopyJson = () => {
    const payload = {
      evaluation,
      acousticTelemetry: telemetry,
      recent_transcript: transcript.slice(-3),
      timestamp: new Date().toISOString()
    };
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div 
        className="w-full max-w-xl h-full bg-[var(--color-surface)] border-l border-[var(--color-border)] shadow-2xl flex flex-col justify-between overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-[var(--color-border)] flex items-center justify-between bg-[var(--color-surface-alt)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-semibold text-base text-[var(--color-text-primary)]">Technical Diagnostics</h2>
              <p className="text-xs text-[var(--color-text-secondary)] font-mono">Session: {evaluation?.session_id || 'SES-ACTIVE'}</p>
            </div>
          </div>
          <button 
            onClick={() => setTechnicalDrawerOpen(false)}
            className="p-1.5 rounded-lg hover:bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-sm">
          {/* Latency & SLA Bar */}
          <div className="p-4 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-500" />
                Inference Latency Profile
              </span>
              <span className="text-xs font-mono font-bold text-emerald-500">
                {telemetry.latency_ms} ms (Target &lt; 250ms)
              </span>
            </div>
            <div className="w-full bg-[var(--color-border)] h-2 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 ${
                  telemetry.latency_ms < 150 ? 'bg-emerald-500' : telemetry.latency_ms < 250 ? 'bg-amber-500' : 'bg-rose-500'
                }`}
                style={{ width: `${Math.min(100, (telemetry.latency_ms / 250) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-[var(--color-text-secondary)] mt-1.5 font-mono">
              <span>0ms</span>
              <span>Acoustic: ~110ms</span>
              <span>Intent: ~75ms</span>
              <span>250ms SLA</span>
            </div>
          </div>

          {/* Acoustic Model: AASIST */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase tracking-wider flex items-center gap-2">
                <Activity className="w-4 h-4 text-purple-500" />
                Layer 1: Acoustic Anti-Spoofing (AASIST)
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-purple-500/10 text-purple-500 border border-purple-500/20">
                ASVspoof 2019 Calibrated
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
                <div className="text-[11px] text-[var(--color-text-secondary)]">Spectral Flatness (SFM)</div>
                <div className="text-base font-mono font-semibold text-[var(--color-text-primary)] mt-0.5">
                  {telemetry.spectral_flatness.toFixed(4)}
                </div>
                <div className="text-[10px] text-[var(--color-text-secondary)] mt-1">
                  {telemetry.spectral_flatness > 0.20 ? (
                    <span className="text-rose-500 flex items-center gap-1 font-medium">
                      <AlertTriangle className="w-3 h-3" /> Vocoder Anomaly
                    </span>
                  ) : (
                    <span className="text-emerald-500 flex items-center gap-1 font-medium">
                      <ShieldCheck className="w-3 h-3" /> Natural Resonances
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
                <div className="text-[11px] text-[var(--color-text-secondary)]">Spectral Rolloff (85%)</div>
                <div className="text-base font-mono font-semibold text-[var(--color-text-primary)] mt-0.5">
                  {Math.round(telemetry.rolloff_hz)} Hz
                </div>
                <div className="text-[10px] text-[var(--color-text-secondary)] mt-1">
                  {telemetry.rolloff_hz < 3600 ? 'Narrowband Telephony (3.4k)' : 'Wideband Studio (7k+)'}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
                <div className="text-[11px] text-[var(--color-text-secondary)]">Harmonicity (HNR)</div>
                <div className="text-base font-mono font-semibold text-[var(--color-text-primary)] mt-0.5">
                  {telemetry.hnr_db} dB
                </div>
                <div className="text-[10px] text-[var(--color-text-secondary)] mt-1">
                  {telemetry.hnr_db > 22 ? 'Robotic Pitch Over-Stability' : 'Normal Human Jitter'}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
                <div className="text-[11px] text-[var(--color-text-secondary)]">VAD Active Ratio</div>
                <div className="text-base font-mono font-semibold text-[var(--color-text-primary)] mt-0.5">
                  {Math.round((telemetry.vad_speech_ratio ?? 0.85) * 100)}%
                </div>
                <div className="text-[10px] text-[var(--color-text-secondary)] mt-1">
                  {telemetry.is_speech ? 'Speech Frame Active' : 'Silence / Non-Vocal'}
                </div>
              </div>
            </div>
          </div>

          {/* Layer 2: Replay & Stream Integrity (PRD §11) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase tracking-wider flex items-center gap-2">
                <Repeat className="w-4 h-4 text-purple-400" />
                Layer 2: Replay &amp; Stream Integrity
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20">
                AASIST Replay + 5 Deterministic Checks
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)] space-y-3">
              {/* Score breakdown: Replay vs Stream Integrity */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-md bg-[var(--color-surface)] border border-[var(--color-border)]">
                  <div className="text-[11px] text-[var(--color-text-secondary)]">Replay Risk (Acoustic)</div>
                  <div className="text-lg font-mono font-bold text-[var(--color-text-primary)] mt-0.5">
                    {Math.round(telemetry.replay_risk ?? 8)} <span className="text-xs font-normal text-[var(--color-text-secondary)]">/ 100</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-md bg-[var(--color-surface)] border border-[var(--color-border)]">
                  <div className="text-[11px] text-[var(--color-text-secondary)]">Stream Integrity Risk</div>
                  <div className="text-lg font-mono font-bold text-[var(--color-text-primary)] mt-0.5">
                    {Math.round(telemetry.stream_integrity_risk ?? 5)} <span className="text-xs font-normal text-[var(--color-text-secondary)]">/ 100</span>
                  </div>
                </div>
              </div>

              {/* 5 Deterministic Checks */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                  Deterministic Integrity Status:
                </div>
                {[
                  {
                    name: 'Duplicate Windows Correlation (r > 0.96)',
                    tripped: telemetry.integrity_checks?.duplicate_windows,
                    desc: 'Checks for repeating virtual audio cable / soundboard frames'
                  },
                  {
                    name: 'Periodic Audio Loop Artifacts',
                    tripped: telemetry.integrity_checks?.loop_artifacts || telemetry.integrity_checks?.repeated_audio,
                    desc: 'Circular buffer autocorrelation across recent spectral frames'
                  },
                  {
                    name: 'Digital Amplitude / Phase Discontinuity',
                    tripped: telemetry.integrity_checks?.digital_discontinuity,
                    desc: 'Step-function jumps violating vocal tract physical acceleration'
                  },
                  {
                    name: 'Telephony Codec / Bandwidth Anomaly',
                    tripped: telemetry.integrity_checks?.codec_anomaly,
                    desc: 'G.711 / 3.4kHz brickwall roll-off and compression artifacts'
                  },
                  {
                    name: 'Comb-Filtering Loudspeaker Replay',
                    tripped: telemetry.integrity_checks?.comb_filtering,
                    desc: 'Room reverberation transfer function and acoustic reflection comb'
                  }
                ].map((chk, i) => (
                  <div key={i} className="flex items-center justify-between text-xs py-1 px-2 rounded bg-[var(--color-surface)] border border-[var(--color-border)]">
                    <span className="text-[var(--color-text-primary)] font-medium truncate max-w-[280px]">
                      {chk.name}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        chk.tripped
                          ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}
                    >
                      {chk.tripped ? 'ALERT' : 'PASS'}
                    </span>
                  </div>
                ))}
              </div>

              {/* PRD §11.4 Limitation Banner */}
              <div className="p-2 rounded-md bg-purple-500/5 border border-purple-500/15 flex items-start gap-2 text-[11px] text-purple-300">
                <ShieldAlert className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Architectural Grounding:</strong> Replay and stream integrity analysis only. Veylora explicitly rejects inferring human liveness from breathing or pauses.
                </span>
              </div>
            </div>
          </div>

          {/* Multilingual Intent Classifier: MuRIL */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase tracking-wider flex items-center gap-2">
                <Languages className="w-4 h-4 text-emerald-500" />
                Layer 3: Multilingual Social Engineering (MuRIL)
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                17 Indian Languages + Code-Mixed
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)] space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-[var(--color-text-secondary)]">Supported Dialects:</span>
                <span className="font-medium text-[var(--color-text-primary)]">English, Hindi (Hinglish), Kannada (Kanglish)</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[var(--color-text-secondary)]">Active Triggers:</span>
                <span className="font-mono font-semibold text-amber-500">
                  {evaluation?.signals.intent.reason || 'None detected'}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[var(--color-text-secondary)]">Intent Severity Confidence:</span>
                <span className="font-mono font-semibold text-[var(--color-text-primary)]">
                  {Math.round((evaluation?.signals.intent.confidence ?? 0.9) * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Fusion Calibration Formula */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-500" />
              Risk Fusion Calibration &amp; Weights
            </h3>

            <div className="p-3.5 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)] space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[var(--color-text-secondary)]">Synthetic Voice Weight (w1):</span>
                <span className="font-mono font-bold text-[var(--color-text-primary)]">0.35 (35%)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--color-text-secondary)]">Intent Severity Weight (w2):</span>
                <span className="font-mono font-bold text-[var(--color-text-primary)]">0.35 (35%)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--color-text-secondary)]">Transaction Context Weight (w3):</span>
                <span className="font-mono font-bold text-[var(--color-text-primary)]">0.20 (20%)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--color-text-secondary)]">Replay / Injection Weight (w4):</span>
                <span className="font-mono font-bold text-[var(--color-text-primary)]">0.10 (10%)</span>
              </div>
              <div className="pt-2 border-t border-[var(--color-border)] flex justify-between items-center text-[11px] text-[var(--color-text-secondary)]">
                <span>Asymmetric Temporal Smoothing (α):</span>
                <span className="font-mono font-semibold text-blue-500">0.60 (Fast Attack Escalation)</span>
              </div>
            </div>
          </div>

          {/* Raw JSON Payload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
                <FileCode className="w-3.5 h-3.5" />
                Raw Evaluation JSON
              </span>
              <button
                onClick={handleCopyJson}
                className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 font-medium transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
            <pre className="p-3 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[11px] font-mono overflow-x-auto text-[var(--color-text-secondary)] max-h-40">
              {JSON.stringify({ evaluation, acousticTelemetry: telemetry }, null, 2)}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-surface-alt)] flex justify-between items-center text-xs text-[var(--color-text-secondary)]">
          <span className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
            Live Diagnostics Stream
          </span>
          <button
            onClick={() => setTechnicalDrawerOpen(false)}
            className="px-4 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-border)] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
