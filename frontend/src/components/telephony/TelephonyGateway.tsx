import React, { useState, useEffect, useRef } from 'react';
import {
  Phone,
  Server,
  GitFork,
  Shield,
  ArrowRight,
  Radio,
  Activity,
  Zap,
  ChevronRight
} from 'lucide-react';

interface GatewayNode {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  borderColor: string;
  bgColor: string;
  protocols: string[];
  details: string[];
  status: string;
}

const GATEWAY_NODES: GatewayNode[] = [
  {
    id: 'pstn',
    title: 'PSTN / Carrier Network',
    subtitle: 'Incoming Call Origin',
    icon: Phone,
    color: 'text-sky-400',
    borderColor: 'border-sky-500/40',
    bgColor: 'bg-sky-500/10',
    protocols: ['SS7', 'ISDN PRI', 'SIP Trunk'],
    details: [
      'Inbound call from external PSTN/VoIP number',
      'Caller ID and ANI metadata extracted',
      'CNAM lookup for initial caller verification',
      'E.164 number normalization and routing'
    ],
    status: 'CONNECTED'
  },
  {
    id: 'pbx',
    title: 'PBX Gateway',
    subtitle: 'Asterisk / FreeSWITCH',
    icon: Server,
    color: 'text-amber-400',
    borderColor: 'border-amber-500/40',
    bgColor: 'bg-amber-500/10',
    protocols: ['SIP INVITE', 'SDP', 'RTP/RTCP'],
    details: [
      'SIP INVITE session negotiation with codec selection',
      'SDP media description: G.711 μ-law / a-law or Opus',
      'RTP media path established (port 10000–20000)',
      'Call recording and CDR logging initiated'
    ],
    status: 'ACTIVE'
  },
  {
    id: 'fork',
    title: 'Audio Stream Fork',
    subtitle: 'RTP Bifurcation Engine',
    icon: GitFork,
    color: 'text-purple-400',
    borderColor: 'border-purple-500/40',
    bgColor: 'bg-purple-500/10',
    protocols: ['RTP Mirror', 'PCM 16kHz', 'WebSocket'],
    details: [
      'RTP stream duplicated via media proxy (SRTP→PCM)',
      'Primary leg → Agent headset (standard call audio)',
      'Secondary leg → VEYLORA (16kHz PCM resampling)',
      'Zero-latency fork with < 5ms additional path delay'
    ],
    status: 'FORKING'
  },
  {
    id: 'veylora',
    title: 'VEYLORA Pipeline',
    subtitle: 'Real-Time Inspection Engine',
    icon: Shield,
    color: 'text-emerald-400',
    borderColor: 'border-emerald-500/40',
    bgColor: 'bg-emerald-500/10',
    protocols: ['WebSocket', 'REST API', 'PCM 16kHz'],
    details: [
      'Layer 1: Acoustic Anti-Spoofing (AASIST features)',
      'Layer 2: Multilingual Intent Accumulator (En/Hi/Kn)',
      'Layer 3: Context & Risk Fusion Engine',
      'Decision: SAFE → CAUTION → SUSPICIOUS → CRITICAL'
    ],
    status: 'ANALYZING'
  }
];

const PROTOCOL_LABELS = [
  { from: 'pstn', to: 'pbx', label: 'SIP INVITE', sublabel: 'Session Initiation' },
  { from: 'pbx', to: 'fork', label: 'RTP Stream', sublabel: 'Real-Time Audio' },
  { from: 'fork', to: 'veylora', label: 'PCM 16kHz', sublabel: 'WebSocket Ingest' }
];

export const TelephonyGateway: React.FC = () => {
  const [activeNode, setActiveNode] = useState<string | null>(null);
  const [animationStep, setAnimationStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(true);
  const animationRef = useRef<number | null>(null);

  // Continuous animation cycle through the 4 nodes
  useEffect(() => {
    if (!isAnimating) return;
    const timer = setInterval(() => {
      setAnimationStep((prev) => (prev + 1) % 4);
    }, 2000);
    return () => clearInterval(timer);
  }, [isAnimating]);

  // Pulse animation for connector lines
  const [pulsePhase, setPulsePhase] = useState(0);
  useEffect(() => {
    const animate = () => {
      setPulsePhase((prev) => (prev + 0.02) % 1);
      animationRef.current = requestAnimationFrame(animate);
    };
    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  const getNodeStatusColor = (status: string) => {
    switch (status) {
      case 'CONNECTED': return 'bg-sky-500';
      case 'ACTIVE': return 'bg-amber-500';
      case 'FORKING': return 'bg-purple-500';
      case 'ANALYZING': return 'bg-emerald-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-5">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
            <Phone className="w-4 h-4 text-sky-500" />
            PSTN / SIP Trunking Gateway Architecture
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)] mt-1">
            Enterprise telephony integration — how VEYLORA intercepts and analyzes live voice calls in real-time
          </p>
        </div>
        <button
          onClick={() => setIsAnimating(!isAnimating)}
          className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold flex items-center gap-1.5 transition-all ${
            isAnimating
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
              : 'bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[var(--color-text-secondary)]'
          }`}
        >
          <Activity className={`w-3 h-3 ${isAnimating ? 'animate-pulse' : ''}`} />
          {isAnimating ? 'Animation ON' : 'Animation OFF'}
        </button>
      </div>

      {/* Main Flow Diagram */}
      <div className="p-5 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-sm">
        {/* Animated Call Flow */}
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2 items-start">
          {GATEWAY_NODES.map((node, idx) => (
            <React.Fragment key={node.id}>
              {/* Node Card */}
              <div
                className={`relative p-4 rounded-xl border-2 transition-all duration-500 cursor-pointer ${
                  activeNode === node.id || animationStep === idx
                    ? `${node.borderColor} ${node.bgColor} shadow-lg scale-[1.02]`
                    : 'border-[var(--color-border)] bg-[var(--color-surface-alt)] hover:border-blue-500/30'
                }`}
                onMouseEnter={() => { setActiveNode(node.id); setIsAnimating(false); }}
                onMouseLeave={() => { setActiveNode(null); setIsAnimating(true); }}
              >
                {/* Status indicator */}
                <div className="absolute -top-1.5 -right-1.5">
                  <span className={`w-3 h-3 rounded-full ${getNodeStatusColor(node.status)} block ${
                    animationStep === idx ? 'animate-ping' : ''
                  }`} />
                </div>

                <div className="flex flex-col items-center text-center">
                  <div className={`p-2.5 rounded-lg ${node.bgColor} mb-2`}>
                    <node.icon className={`w-5 h-5 ${node.color}`} />
                  </div>
                  <h4 className={`text-xs font-bold ${node.color} leading-tight`}>{node.title}</h4>
                  <p className="text-[10px] text-[var(--color-text-secondary)] mt-0.5 leading-snug">{node.subtitle}</p>

                  {/* Protocol badges */}
                  <div className="flex flex-wrap justify-center gap-1 mt-2">
                    {node.protocols.map((proto) => (
                      <span
                        key={proto}
                        className="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-secondary)]"
                      >
                        {proto}
                      </span>
                    ))}
                  </div>

                  {/* Status label */}
                  <span className={`mt-2 px-2 py-0.5 rounded-full text-[9px] font-bold ${node.bgColor} ${node.color} border ${node.borderColor}`}>
                    {node.status}
                  </span>
                </div>
              </div>

              {/* Connector Arrow (between nodes) */}
              {idx < GATEWAY_NODES.length - 1 && (
                <div className="hidden md:flex flex-col items-center justify-center h-full py-8">
                  <div className="relative flex flex-col items-center">
                    {/* Protocol label */}
                    <span className="text-[9px] font-mono font-bold text-blue-400 mb-1 whitespace-nowrap">
                      {PROTOCOL_LABELS[idx]?.label}
                    </span>

                    {/* Animated arrow connector */}
                    <div className="relative w-8 h-0.5 bg-gradient-to-r from-blue-500/40 to-blue-500/80 rounded-full overflow-hidden">
                      <div
                        className="absolute top-0 h-full w-3 bg-blue-400 rounded-full"
                        style={{
                          left: `${((pulsePhase + idx * 0.33) % 1) * 100}%`,
                          opacity: 0.8,
                          transition: 'none'
                        }}
                      />
                    </div>
                    <ArrowRight className="w-3 h-3 text-blue-500 mt-0.5" />

                    {/* Sub-label */}
                    <span className="text-[8px] text-[var(--color-text-secondary)] mt-0.5 whitespace-nowrap">
                      {PROTOCOL_LABELS[idx]?.sublabel}
                    </span>
                  </div>
                </div>
              )}

              {/* Mobile connector (vertical) */}
              {idx < GATEWAY_NODES.length - 1 && (
                <div className="flex md:hidden items-center justify-center py-1">
                  <div className="flex flex-col items-center">
                    <span className="text-[9px] font-mono font-bold text-blue-400">
                      {PROTOCOL_LABELS[idx]?.label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-blue-500 rotate-90" />
                  </div>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Expanded Detail Panel (shows on hover/click) */}
      {activeNode && (
        <div className="p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] animate-fadeIn">
          {(() => {
            const node = GATEWAY_NODES.find((n) => n.id === activeNode);
            if (!node) return null;
            return (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`p-1.5 rounded-lg ${node.bgColor}`}>
                    <node.icon className={`w-4 h-4 ${node.color}`} />
                  </div>
                  <div>
                    <h4 className={`text-xs font-bold ${node.color}`}>{node.title}</h4>
                    <p className="text-[10px] text-[var(--color-text-secondary)]">{node.subtitle}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {node.details.map((detail, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 p-2.5 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]"
                    >
                      <Zap className={`w-3 h-3 ${node.color} shrink-0 mt-0.5`} />
                      <span className="text-[11px] text-[var(--color-text-primary)] leading-snug">{detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Enterprise Integration Architecture Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* SIP Trunking */}
        <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
          <div className="flex items-center gap-2 mb-2">
            <Radio className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">SIP Trunk Interface</span>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">Protocol</span>
              <span className="font-mono font-bold text-sky-400">SIP/TLS 5061</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">Codec</span>
              <span className="font-mono font-bold text-sky-400">G.711 μ-law</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">RTP Payload</span>
              <span className="font-mono font-bold text-sky-400">Type 0 (8kHz)</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">SRTP Encryption</span>
              <span className="font-mono font-bold text-emerald-400">AES-128</span>
            </div>
          </div>
        </div>

        {/* RTP Fork */}
        <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
          <div className="flex items-center gap-2 mb-2">
            <GitFork className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">Audio Fork Engine</span>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">Fork Latency</span>
              <span className="font-mono font-bold text-purple-400">&lt; 5ms</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">Resample Rate</span>
              <span className="font-mono font-bold text-purple-400">8kHz → 16kHz</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">Output Format</span>
              <span className="font-mono font-bold text-purple-400">PCM 16-bit LE</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">Transport</span>
              <span className="font-mono font-bold text-purple-400">WebSocket</span>
            </div>
          </div>
        </div>

        {/* VEYLORA Integration */}
        <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">VEYLORA Endpoint</span>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">Ingest API</span>
              <span className="font-mono font-bold text-emerald-400">ws://veylora/ws</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">Chunk Size</span>
              <span className="font-mono font-bold text-emerald-400">4096 samples</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">Inference SLA</span>
              <span className="font-mono font-bold text-emerald-400">P99 &lt; 250ms</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--color-text-secondary)]">Decision Layers</span>
              <span className="font-mono font-bold text-emerald-400">3 (Acoustic+Intent+Context)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Call Flow Sequence Diagram */}
      <div className="p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
        <h3 className="text-xs font-bold text-[var(--color-text-primary)] mb-3 flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-blue-500" />
          Call Interception Sequence (SIP INVITE → Risk Decision)
        </h3>
        <div className="space-y-2">
          {[
            { step: '1', label: 'SIP INVITE', desc: 'Incoming call arrives at PBX via SIP trunk', time: 't=0ms', color: 'text-sky-400', bg: 'bg-sky-500/10', border: 'border-sky-500/30' },
            { step: '2', label: 'SDP Negotiate', desc: 'Codec selection (G.711/Opus) and media port allocation', time: 't=50ms', color: 'text-sky-400', bg: 'bg-sky-500/10', border: 'border-sky-500/30' },
            { step: '3', label: 'RTP Established', desc: 'Bidirectional audio stream begins between caller and agent', time: 't=100ms', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
            { step: '4', label: 'Stream Fork', desc: 'Media proxy duplicates RTP → agent headset + VEYLORA PCM feed', time: 't=105ms', color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
            { step: '5', label: 'PCM Ingest', desc: '16kHz 16-bit PCM chunks streamed to VEYLORA via WebSocket', time: 't=110ms', color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
            { step: '6', label: 'Layer 1 Analysis', desc: 'Acoustic anti-spoofing: SFM, rolloff, HNR, replay detection', time: 't=150ms', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
            { step: '7', label: 'Layer 2+3 Fusion', desc: 'Intent accumulator + context engine → dominant signal rule → risk decision', time: 't=220ms', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
            { step: '8', label: 'SOC Dashboard', desc: 'Risk state broadcast to SOC operator dashboard and citizen mobile shield', time: 't=225ms', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' }
          ].map((item, i) => (
            <div
              key={i}
              className={`flex items-center gap-3 p-2.5 rounded-lg ${item.bg} border ${item.border} transition-all ${
                animationStep === Math.floor(i / 2) ? 'scale-[1.01] shadow-sm' : ''
              }`}
            >
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${item.bg} ${item.color} border ${item.border} shrink-0`}>
                {item.step}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-bold ${item.color}`}>{item.label}</span>
                  <span className="text-[9px] font-mono text-[var(--color-text-secondary)]">{item.time}</span>
                </div>
                <p className="text-[10px] text-[var(--color-text-secondary)] leading-snug truncate">{item.desc}</p>
              </div>
              <ArrowRight className={`w-3 h-3 ${item.color} shrink-0`} />
            </div>
          ))}
        </div>

        {/* Total latency summary */}
        <div className="mt-3 flex items-center justify-center gap-3 p-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
          <Zap className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold text-emerald-400">
            Total End-to-End Latency: SIP INVITE → Risk Decision = ~225ms (well within 250ms SLA)
          </span>
        </div>
      </div>
    </div>
  );
};
