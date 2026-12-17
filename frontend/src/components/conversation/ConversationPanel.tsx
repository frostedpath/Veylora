import React from 'react';
import type { TranscriptEntry, ConversationState } from '../../types/risk';
import { Bot, User, AlertCircle, ShieldAlert, Activity, RotateCcw } from 'lucide-react';
import { useAppStore } from '../../store/appStore';

interface ConversationPanelProps {
  transcript: TranscriptEntry[];
  conversationState?: ConversationState | null;
}

const STAGES = [
  { level: 0, label: '0. Baseline', short: 'Baseline' },
  { level: 1, label: '1. Authority Claim', short: 'Authority' },
  { level: 2, label: '2. Pretext Crisis', short: 'Pretext' },
  { level: 3, label: '3. Credential Extract', short: 'Credentials' },
  { level: 4, label: '4. Coercive Urgency', short: 'Urgency' }
];

export const ConversationPanel: React.FC<ConversationPanelProps> = ({ transcript, conversationState }) => {
  const { demoScenarioRunning, interimTranscript, clearTranscript } = useAppStore();

  const activeLevel = conversationState?.stage_level ?? 0;

  const getStageColor = (level: number) => {
    switch (level) {
      case 1:
        return 'border-blue-500/30 bg-blue-500/10 text-blue-400';
      case 2:
        return 'border-amber-500/30 bg-amber-500/10 text-amber-400';
      case 3:
        return 'border-orange-500/30 bg-orange-500/10 text-orange-400 animate-pulse';
      case 4:
        return 'border-rose-500/40 bg-rose-500/15 text-rose-400 animate-pulse';
      default:
        return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400';
    }
  };

  return (
    <div className="flex flex-col h-[520px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm overflow-hidden">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">Conversation-State Stream</h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Multi-Turn Analysis
            </span>
          </div>
          <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
            Turn-by-turn social-engineering escalation tracking
          </p>
        </div>
        <div className="flex items-center gap-2">
          {conversationState?.detected_language && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-400 border border-purple-500/30 uppercase tracking-wider">
              {conversationState.detected_language}
            </span>
          )}
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            LIVE
          </span>
          {transcript.length > 0 && (
            <button
              onClick={clearTranscript}
              title="Reset and clear conversation chat stream"
              className="p-1 px-2 rounded-md text-[10px] font-semibold text-[var(--color-text-secondary)] hover:text-rose-400 bg-[var(--color-surface-alt)] hover:bg-rose-500/10 border border-[var(--color-border)] flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Attack Progression Staging Bar (PRD §12.4) */}
      <div className="px-4 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-surface)]/60">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-primary)]">
            <Activity className="w-3.5 h-3.5 text-blue-500" />
            <span>Attack Staging Trajectory</span>
          </div>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStageColor(activeLevel)}`}>
            {conversationState ? `STAGE ${activeLevel}: ${conversationState.current_stage}` : 'STAGE 0: BASELINE'}
          </span>
        </div>

        {/* 5-Step Visual Progression Gauge */}
        <div className="grid grid-cols-5 gap-1.5">
          {STAGES.map((s) => {
            const isCompleted = activeLevel >= s.level;
            const isCurrent = activeLevel === s.level;
            return (
              <div
                key={s.level}
                className={`flex flex-col items-center py-1 px-1 rounded-md border text-center transition-all ${
                  isCurrent
                    ? 'bg-blue-500/15 border-blue-500/40 text-blue-400 font-bold shadow-xs'
                    : isCompleted
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    : 'bg-[var(--color-surface-alt)]/50 border-[var(--color-border)] text-[var(--color-text-secondary)] opacity-50'
                }`}
              >
                <span className="text-[10px] leading-tight truncate w-full">{s.short}</span>
              </div>
            );
          })}
        </div>

        {conversationState?.attack_narrative && conversationState.attack_narrative !== 'Awaiting conversation start' && (
          <p className="text-[11px] text-[var(--color-text-secondary)] mt-2 flex items-center gap-1.5 italic">
            <ShieldAlert className="w-3 h-3 text-amber-500 shrink-0" />
            <span className="truncate">{conversationState.attack_narrative}</span>
          </p>
        )}
      </div>

      {/* Transcript Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {transcript.length === 0 && !interimTranscript ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-[var(--color-text-secondary)] p-6">
            <Bot className="w-8 h-8 mb-2 opacity-40 animate-pulse text-blue-500" />
            <p className="text-sm font-medium">Awaiting incoming voice stream...</p>
            <p className="text-xs mt-1 max-w-xs">
              Start a demo scenario or speak into microphone to observe real-time conversation-state accumulation across turns.
            </p>
          </div>
        ) : (
          <>
            {transcript.map((entry, index) => {
              const isCaller = entry.speaker.toLowerCase().includes('caller') || entry.speaker.toLowerCase().includes('impersonator');
              return (
                <div key={index} className="space-y-1.5 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`p-1 px-1.5 rounded-md text-xs font-bold flex items-center gap-1 ${
                          isCaller ? 'bg-rose-500/10 text-rose-500' : 'bg-blue-500/10 text-blue-500'
                        }`}
                      >
                        {isCaller ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
                        <span>{entry.speaker}</span>
                      </div>
                      {entry.stage && entry.stage !== 'Evaluating...' && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20">
                          {entry.stage}
                        </span>
                      )}
                      {entry.language && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[var(--color-text-secondary)] uppercase">
                          {entry.language}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-[var(--color-text-secondary)]">
                      {new Date(entry.timestamp * 1000).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] font-medium leading-relaxed">
                    "{entry.text}"
                  </div>

                  {entry.intents && entry.intents.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {entry.intents.map((intent, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide uppercase bg-rose-500/15 text-rose-500 border border-rose-500/30"
                        >
                          <AlertCircle className="w-2.5 h-2.5" />
                          {intent.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Real-Time Live Speech Streaming Card */}
            {interimTranscript && (
              <div className="space-y-1.5 animate-fadeIn p-3 rounded-xl border border-blue-500/40 bg-blue-500/10 shadow-sm transition-all">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1 px-1.5 rounded-md text-xs font-bold flex items-center gap-1 bg-blue-500/20 text-blue-400">
                      <User className="w-3 h-3 animate-pulse" />
                      <span>Live Microphone</span>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Transcribing...
                    </span>
                  </div>
                  <span className="text-[10px] text-blue-400 font-mono">streaming realtime</span>
                </div>

                <div className="text-sm text-[var(--color-text-primary)] font-medium italic leading-relaxed">
                  &ldquo;{interimTranscript}&rdquo;<span className="inline-block w-1.5 h-3.5 ml-1 bg-blue-500 animate-pulse" />
                </div>
              </div>
            )}
          </>
        )}

        {demoScenarioRunning && (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-400 animate-fadeIn">
            <div className="flex items-end gap-1 h-3.5 px-1">
              <span className="w-1 h-2 bg-blue-400 rounded-full animate-pulse" style={{ animationDuration: '600ms' }} />
              <span className="w-1 h-3.5 bg-blue-400 rounded-full animate-pulse" style={{ animationDuration: '400ms' }} />
              <span className="w-1 h-1.5 bg-blue-400 rounded-full animate-pulse" style={{ animationDuration: '800ms' }} />
              <span className="w-1 h-3 bg-blue-400 rounded-full animate-pulse" style={{ animationDuration: '500ms' }} />
            </div>
            <span className="font-semibold text-xs tracking-wide">
              Speech in progress... transcribing upon sentence completion
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
