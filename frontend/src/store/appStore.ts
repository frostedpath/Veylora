import { create } from 'zustand';
import type { RiskEvaluation, TranscriptEntry, AcousticTelemetry, ConversationState, OperatorProfile } from '../types/risk';

export const DEFAULT_OPERATORS: OperatorProfile[] = [
  {
    id: 'OP-L1-01',
    name: 'Priya Sharma',
    role: 'L1_ANALYST',
    badge: 'L1 SOC Analyst',
    department: 'Triage & Monitoring Desk',
    clearance_level: 'Tier-1 (< ₹10L)',
    avatar_initials: 'PS'
  },
  {
    id: 'OP-L2-04',
    name: 'Rajesh Kumar',
    role: 'L2_INVESTIGATOR',
    badge: 'L2 Forensic Investigator',
    department: 'Acoustic Forensics Unit',
    clearance_level: 'Tier-2 (< ₹25L)',
    avatar_initials: 'RK'
  },
  {
    id: 'OP-SUPV-09',
    name: 'Vikramaditya Singhania',
    role: 'SOC_SUPERVISOR',
    badge: 'SOC Supervisor & Compliance',
    department: 'Cyber Defense & Compliance Authority',
    clearance_level: 'Tier-3 Dual-Custody (Unlimited)',
    avatar_initials: 'VS'
  }
];

interface AppState {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  activeTab: 'live' | 'overview' | 'incidents' | 'audit' | 'analytics';
  setActiveTab: (tab: 'live' | 'overview' | 'incidents' | 'audit' | 'analytics') => void;
  sessionId: string;
  setSessionId: (id: string) => void;
  currentOperator: OperatorProfile;
  setCurrentOperator: (op: OperatorProfile) => void;
  availableOperators: OperatorProfile[];
  evaluation: RiskEvaluation | null;
  setEvaluation: (evaluation: RiskEvaluation) => void;
  transcript: TranscriptEntry[];
  addTranscriptEntry: (entry: TranscriptEntry) => void;
  clearTranscript: () => void;
  isConnected: boolean;
  setIsConnected: (connected: boolean) => void;
  demoScenarioRunning: boolean;
  setDemoScenarioRunning: (running: boolean) => void;
  acousticTelemetry: AcousticTelemetry | null;
  setAcousticTelemetry: (telemetry: AcousticTelemetry | null) => void;
  conversationState: ConversationState | null;
  setConversationState: (state: ConversationState | null) => void;
  technicalDrawerOpen: boolean;
  setTechnicalDrawerOpen: (open: boolean) => void;
  selectedScenario: string;
  setSelectedScenario: (scenario: string) => void;
  interimTranscript: string;
  setInterimTranscript: (text: string) => void;
  mobileCallStatus: 'incoming' | 'connecting' | 'active' | 'ended' | 'locked';
  setMobileCallStatus: (status: 'incoming' | 'connecting' | 'active' | 'ended' | 'locked') => void;
}

const getInitialTheme = (): 'dark' | 'light' => {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('veylora-theme');
      if (saved === 'dark' || saved === 'light') {
        if (saved === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        return saved;
      }
    } catch {
      // ignore
    }
    if (document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    document.documentElement.classList.add('dark');
    return 'dark';
  }
  return 'dark';
};

export const useAppStore = create<AppState>((set) => ({
  theme: getInitialTheme(),
  currentOperator: DEFAULT_OPERATORS[0],
  setCurrentOperator: (op) => set({ currentOperator: op }),
  availableOperators: DEFAULT_OPERATORS,
  toggleTheme: () =>
    set((state) => {
      // Check actual DOM state to eliminate any desync glitch on first click
      const isCurrentlyDark = typeof document !== 'undefined'
        ? document.documentElement.classList.contains('dark')
        : state.theme === 'dark';

      const nextTheme: 'dark' | 'light' = isCurrentlyDark ? 'light' : 'dark';
      if (typeof document !== 'undefined') {
        if (nextTheme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        try {
          localStorage.setItem('veylora-theme', nextTheme);
        } catch {
          // ignore
        }
      }
      return { theme: nextTheme };
    }),
  activeTab: 'live',
  setActiveTab: (tab) => set({ activeTab: tab }),
  sessionId: 'SES-DEMO-01',
  setSessionId: (id) => set({ sessionId: id }),
  evaluation: {
    session_id: 'SES-DEMO-01',
    risk_score: 8.0,
    risk_state: 'SAFE',
    signals: {
      synthetic_voice: { risk: 8.0, confidence: 0.95, available: true, reason: 'Natural acoustic harmonics', timestamp: Date.now() },
      injection: { risk: 5.0, confidence: 0.95, available: true, reason: 'Clean continuous stream', timestamp: Date.now() },
      intent: { risk: 5.0, confidence: 0.95, available: true, reason: 'Awaiting speech input', timestamp: Date.now() },
      context: { risk: 15.0, confidence: 0.95, available: true, reason: 'Verified baseline profile', timestamp: Date.now() }
    },
    recommendation: 'ALLOW',
    reasons: ['No suspicious signals observed'],
    degraded: false,
    transaction_status: 'ACTIVE',
    timestamp: Date.now()
  },
  setEvaluation: (evaluation) => set({ evaluation }),
  transcript: [],
  addTranscriptEntry: (entry) =>
    set((state) => {
      const cleanText = entry.text.trim();
      if (!cleanText) return state;

      const norm = (s: string) => s.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()।?!]/g, '').replace(/\s+/g, ' ').trim();
      const cleanNorm = norm(cleanText);

      // Find any existing entry matching this normalized sentence
      const existingIdx = state.transcript.findIndex((t) => {
        const tNorm = norm(t.text);
        return tNorm === cleanNorm || tNorm.includes(cleanNorm) || cleanNorm.includes(tNorm);
      });

      if (existingIdx !== -1) {
        const updated = [...state.transcript];
        const existing = updated[existingIdx];
        const resolvedStage = (entry.stage && entry.stage !== 'Evaluating...') 
          ? entry.stage 
          : (existing.stage && existing.stage !== 'Evaluating...' ? existing.stage : entry.stage);

        updated[existingIdx] = {
          ...existing,
          ...entry,
          intents: entry.intents?.length ? entry.intents : existing.intents,
          stage: resolvedStage,
          language: entry.language || existing.language
        };
        return { transcript: updated };
      }
      return { transcript: [...state.transcript, entry] };
    }),
  clearTranscript: () => set({ transcript: [] }),
  isConnected: false,
  setIsConnected: (connected) => set({ isConnected: connected }),
  demoScenarioRunning: false,
  setDemoScenarioRunning: (running) => set({ demoScenarioRunning: running }),
  acousticTelemetry: {
    spectral_flatness: 0.045,
    rolloff_hz: 6500,
    hnr_db: 15.2,
    latency_ms: 112,
    is_speech: false,
    vad_speech_ratio: 0.0
  },
  setAcousticTelemetry: (telemetry) => set({ acousticTelemetry: telemetry }),
  conversationState: null,
  setConversationState: (state) => set({ conversationState: state }),
  technicalDrawerOpen: false,
  setTechnicalDrawerOpen: (open) => set({ technicalDrawerOpen: open }),
  selectedScenario: 'SCENARIO_B',
  setSelectedScenario: (scenario) => set({ selectedScenario: scenario }),
  interimTranscript: '',
  setInterimTranscript: (text) => set({ interimTranscript: text }),
  mobileCallStatus: 'incoming',
  setMobileCallStatus: (status) => set({ mobileCallStatus: status })
}));
