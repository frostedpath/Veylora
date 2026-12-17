import React, { useState, useRef } from 'react';
import { Play, Pause, Upload, Sparkles, ShieldCheck, ShieldAlert, Cpu, Activity, Zap, RotateCcw } from 'lucide-react';

interface TestResult {
  preset_id?: string;
  sample_name: string;
  generator_type: string;
  vocoder: string;
  verdict: string;
  verdict_color: string;
  confidence_text: string;
  synthetic_risk: number;
  injection_risk: number;
  is_speech: boolean;
  spectral_flatness: number;
  spectral_rolloff_hz: number;
  voiced_hnr_db: number;
  comb_filter_index: number;
  analysis_latency_ms: number;
  audio_duration_sec: number;
  timestamp: number;
}

const PRESETS = [
  {
    id: 'elevenlabs_impersonation',
    name: 'ElevenLabs AI Impersonation',
    desc: 'CEO Pretext, ₹25L Wire Demand',
    filename: 'sample_ai_impersonation.wav',
    type: 'ElevenLabs v2 / HiFi-GAN',
    tag: 'CRITICAL ATTACK',
    color: 'border-rose-500/30 bg-rose-500/10 text-rose-400'
  },
  {
    id: 'bark_cloned',
    name: 'Bark Neural Voice Clone',
    desc: 'Kannada Medical Urgency Transfer',
    filename: 'sample_kannada_transfer.wav',
    type: 'Bark (Suno RVQ Codec)',
    tag: 'NEURAL CLONE',
    color: 'border-purple-500/30 bg-purple-500/10 text-purple-400'
  },
  {
    id: 'hindi_kyc',
    name: 'StyleTTS 2 Hindi Phishing',
    desc: 'PAN/Aadhaar OTP Extraction',
    filename: 'sample_hindi_phishing.wav',
    type: 'StyleTTS 2 + Telephony GSM',
    tag: 'DIALECT ATTACK',
    color: 'border-amber-500/30 bg-amber-500/10 text-amber-400'
  },
  {
    id: 'genuine_human',
    name: 'Genuine Human Caller',
    desc: 'Clean Wideband Support Request',
    filename: 'sample_genuine_support.wav',
    type: 'Biological Vocal Tract',
    tag: 'CLEAN BASELINE',
    color: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
  }
];

export const DatasetIngestionTestbench: React.FC = () => {
  const [activePreset, setActivePreset] = useState<string>('elevenlabs_impersonation');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedPresetObj = PRESETS.find(p => p.id === activePreset) || PRESETS[0];

  const runTest = async (presetId?: string, base64Audio?: string) => {
    setLoading(true);
    try {
      const payload: any = {};
      if (presetId) {
        payload.preset_id = presetId;
      } else if (base64Audio) {
        payload.audio_base64 = base64Audio;
      } else {
        payload.preset_id = activePreset;
      }

      const res = await fetch('http://localhost:8000/api/benchmarks/test-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error('Benchmark test error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePresetSelect = (presetId: string) => {
    setActivePreset(presetId);
    setUploadedFileName(null);
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    runTest(presetId);
  };

  const togglePlayback = () => {
    if (!audioRef.current) {
      const audio = new Audio(`http://localhost:8000/audio-samples/${selectedPresetObj.filename}`);
      audioRef.current = audio;
      audio.onended = () => setIsPlaying(false);
    } else {
      audioRef.current.src = `http://localhost:8000/audio-samples/${selectedPresetObj.filename}`;
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(console.error);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const arrayBuffer = reader.result as ArrayBuffer;
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const b64 = btoa(binary);
      runTest(undefined, b64);
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            <h3 className="text-base font-bold text-[var(--color-text-primary)]">
              Synthetic Audio Ingestion &amp; Live Inspection Test Bench
            </h3>
          </div>
          <p className="text-xs text-[var(--color-text-secondary)] mt-1">
            Evaluate raw WAV audio streams through VEYLORA's AASIST feature extractor and spectro-temporal fingerprinting engine
          </p>
        </div>

        {/* Custom Upload Button */}
        <div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".wav,.mp3"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--color-surface-alt)] hover:bg-purple-600/20 text-[var(--color-text-primary)] border border-[var(--color-border)] hover:border-purple-500/40 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Upload className="w-3.5 h-3.5 text-purple-400" />
            <span>Upload Test WAV</span>
          </button>
        </div>
      </div>

      {/* Preset Audio Chips */}
      <div>
        <div className="text-[11px] font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">
          Select Standardized Benchmark Audio Preset:
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PRESETS.map(preset => {
            const isSelected = activePreset === preset.id && !uploadedFileName;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetSelect(preset.id)}
                className={`p-3 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'border-purple-500 bg-purple-500/10 shadow-md shadow-purple-500/10 ring-1 ring-purple-500/50'
                    : 'border-[var(--color-border)] bg-[var(--color-surface-alt)]/50 hover:bg-[var(--color-surface-alt)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[var(--color-text-primary)] truncate">{preset.name}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0 ${preset.color}`}>
                      {preset.tag}
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--color-text-secondary)] mt-0.5 line-clamp-1">{preset.desc}</div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-[var(--color-border)] text-[10px] font-mono text-[var(--color-text-secondary)]">
                  <span>{preset.type}</span>
                  {isSelected && <span className="text-purple-400 font-bold">● Active</span>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Playback & Inspection Row */}
      <div className="p-4 rounded-xl bg-[var(--color-surface-alt)]/60 border border-[var(--color-border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlayback}
            className="w-10 h-10 rounded-full bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center shadow-lg shadow-purple-500/20 transition-all cursor-pointer shrink-0"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>
          <div>
            <div className="text-xs font-bold text-[var(--color-text-primary)]">
              {uploadedFileName ? `Custom File: ${uploadedFileName}` : selectedPresetObj.name}
            </div>
            <div className="text-[10px] font-mono text-[var(--color-text-secondary)] mt-0.5">
              Source: {uploadedFileName ? 'Uploaded PCM buffer' : selectedPresetObj.filename} (16kHz Mono PCM)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => runTest(uploadedFileName ? undefined : activePreset)}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-500/25 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                <span>Running Acoustic Engine...</span>
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5" />
                <span>Execute AASIST Analysis</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Results Display */}
      {result && (
        <div className="p-5 rounded-xl bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-surface-alt)] border border-[var(--color-border)] space-y-4 shadow-lg">
          {/* Top Verdict Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--color-border)]">
            <div className="flex items-center gap-3">
              {result.verdict === 'SYNTHETIC_DETECTED' ? (
                <div className="w-12 h-12 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                  <ShieldAlert className="w-7 h-7" />
                </div>
              ) : result.verdict === 'SUSPICIOUS' ? (
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Activity className="w-7 h-7" />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <ShieldCheck className="w-7 h-7" />
                </div>
              )}

              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Classification Verdict:
                </div>
                <div className="text-lg font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                  <span>{result.verdict.replace('_', ' ')}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                    result.verdict === 'SYNTHETIC_DETECTED'
                      ? 'bg-rose-500/20 text-rose-300'
                      : result.verdict === 'SUSPICIOUS'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}>
                    {result.confidence_text}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-[10px] text-[var(--color-text-secondary)] font-mono">Analysis Latency</div>
              <div className="text-base font-bold font-mono text-emerald-400">
                {result.analysis_latency_ms} ms
              </div>
              <div className="text-[10px] text-[var(--color-text-secondary)] font-mono">
                Duration: {result.audio_duration_sec}s
              </div>
            </div>
          </div>

          {/* Feature Breakdown Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
              <div className="text-[10px] text-[var(--color-text-secondary)] uppercase">Spectral Flatness (SFM)</div>
              <div className="text-base font-bold font-mono text-purple-400 mt-1">{result.spectral_flatness}</div>
              <div className="text-[10px] text-[var(--color-text-secondary)] mt-0.5">
                {result.spectral_flatness > 0.20 ? 'Abnormal Vocoder signature' : 'Natural harmonic decay'}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
              <div className="text-[10px] text-[var(--color-text-secondary)] uppercase">Voiced HNR (dB)</div>
              <div className="text-base font-bold font-mono text-blue-400 mt-1">{result.voiced_hnr_db} dB</div>
              <div className="text-[10px] text-[var(--color-text-secondary)] mt-0.5">
                Harmonic-to-noise ratio
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
              <div className="text-[10px] text-[var(--color-text-secondary)] uppercase">Spectral Rolloff</div>
              <div className="text-base font-bold font-mono text-teal-400 mt-1">{result.spectral_rolloff_hz} Hz</div>
              <div className="text-[10px] text-[var(--color-text-secondary)] mt-0.5">
                85% energy frequency ceiling
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
              <div className="text-[10px] text-[var(--color-text-secondary)] uppercase">Comb Filter / Replay</div>
              <div className="text-base font-bold font-mono text-amber-400 mt-1">{result.comb_filter_index}</div>
              <div className="text-[10px] text-[var(--color-text-secondary)] mt-0.5">
                Acoustic replay index
              </div>
            </div>
          </div>

          {/* Generator Fingerprint Footer */}
          <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400 shrink-0" />
              <span className="text-[var(--color-text-primary)]">
                <strong>Inferred Neural Generator:</strong> {result.generator_type} ({result.vocoder})
              </span>
            </div>
            <span className="font-mono text-purple-400 text-[11px] font-bold">
              Synthetic Risk: {result.synthetic_risk}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
