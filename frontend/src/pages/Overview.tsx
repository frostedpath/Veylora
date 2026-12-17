import React from 'react';
import { useAppStore } from '../store/appStore';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import { TelephonyGateway } from '../components/telephony/TelephonyGateway';

export const OverviewPage: React.FC = () => {
  const { setActiveTab } = useAppStore();

  const architectureLayers = [
    {
      title: 'Layer 1: AASIST Synthetic Voice Detection',
      desc: 'Audio Anti-Spoofing Spectro-Temporal Graph Attention Network analyzing 2–4s raw audio windows for TTS and cloned voice artifacts.',
      status: 'Active (Zero-Cost Inference)'
    },
    {
      title: 'Layer 2: Replay & Physical Stream Integrity',
      desc: 'Spectral autocorrelation, duplicate phase window checks, and loop discontinuity detection against injection attacks.',
      status: 'Active'
    },
    {
      title: 'Layer 3: Conversation AI & Social Engineering',
      desc: 'Multilingual ASR coupled with intent classification for Indian contexts (Hindi, Kannada, English, Hinglish).',
      status: 'Active'
    },
    {
      title: 'Layer 4: Context & Transaction Risk Engine',
      desc: 'Evaluates transaction value, unverified caller status, and historic trust profiles into high-stakes threat scores.',
      status: 'Active'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="p-8 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-xl shadow-blue-500/10">
        <div className="max-w-2xl space-y-3">
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 backdrop-blur-md">
            SIH Problem Statement 26104
          </span>
          <h2 className="text-3xl font-black tracking-tight">VEYLORA Voice Fraud Firewall</h2>
          <p className="text-sm text-blue-100 leading-relaxed font-normal">
            A real-time security decision-support firewall that prevents voice impersonation and fraudulent financial authorization by combining acoustic authenticity, stream integrity, intent analysis, and transaction context.
          </p>
          <div className="pt-2">
            <button
              onClick={() => setActiveTab('live')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-blue-600 font-bold text-xs shadow-lg hover:bg-blue-50 transition cursor-pointer"
            >
              Launch Live Monitoring Console
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {architectureLayers.map((layer, idx) => (
          <div key={idx} className="p-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[var(--color-text-primary)]">{layer.title}</h3>
              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" />
                {layer.status}
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              {layer.desc}
            </p>
          </div>
        ))}
      </div>

      {/* PSTN / SIP Trunking Gateway Architecture (PRD §11) */}
      <TelephonyGateway />
    </div>
  );
};
