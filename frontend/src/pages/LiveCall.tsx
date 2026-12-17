import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/appStore';
import { RiskGauge } from '../components/risk/RiskGauge';
import { SignalCards } from '../components/risk/SignalCards';
import { ConversationPanel } from '../components/conversation/ConversationPanel';
import { TransactionCard } from '../components/transaction/TransactionCard';
import { VerificationModal } from '../components/transaction/VerificationModal';
import { AudioController } from '../components/audio/AudioController';
import { TechnicalDrawer } from '../components/diagnostics/TechnicalDrawer';
import { Cpu } from 'lucide-react';
import type { VerificationActionPayload } from '../types/risk';

export const LiveCallPage: React.FC = () => {
  const {
    evaluation,
    setEvaluation,
    transcript,
    addTranscriptEntry,
    clearTranscript,
    sessionId,
    setIsConnected,
    setAcousticTelemetry,
    conversationState,
    setConversationState,
    setTechnicalDrawerOpen,
    setDemoScenarioRunning
  } = useAppStore();

  const wsRef = useRef<WebSocket | null>(null);
  // Accumulate risk score history for the sparkline
  const [scoreHistory, setScoreHistory] = useState<number[]>([8]);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);

  useEffect(() => {
    const host = window.location.hostname || 'localhost';
    const ws = new WebSocket(`ws://${host}:8000/ws/${sessionId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      (window as any).__veylora_ws__ = ws;
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'RISK_UPDATE') {
          setEvaluation(data.evaluation);
          if (data.transcript_entry) addTranscriptEntry(data.transcript_entry);
          if (data.acoustic_telemetry) setAcousticTelemetry(data.acoustic_telemetry);
          if (data.conversation_state) setConversationState(data.conversation_state);
        } else if (data.type === 'CALL_HUNG_UP') {
          // Immediately terminate call across desktop SOC
          setDemoScenarioRunning(false);
          window.dispatchEvent(new CustomEvent('veylora:hangup'));
          if (data.evaluation) setEvaluation(data.evaluation);
          if (data.conversation_state) setConversationState(data.conversation_state);
        } else if (data.type === 'TRANSACTION_ACTION') {
          if (data.transaction_status === 'BLOCKED' || data.action === 'VERIFY_FAILED') {
            setDemoScenarioRunning(false);
            window.dispatchEvent(new CustomEvent('veylora:hangup'));
          }
          if (data.evaluation) setEvaluation(data.evaluation);
        } else if (data.type === 'DEMO_STARTED') {
          setConversationState(data.conversation_state || null);
          setScoreHistory([data.evaluation?.risk_score ?? 8]);
          if (data.evaluation) setEvaluation(data.evaluation);
          if (data.acoustic_telemetry) setAcousticTelemetry(data.acoustic_telemetry);
        } else if (data.type === 'SESSION_RESET') {
          setDemoScenarioRunning(false);
          window.dispatchEvent(new CustomEvent('veylora:hangup'));
          clearTranscript();
          setConversationState(data.conversation_state || null);
          setScoreHistory([data.evaluation?.risk_score ?? 8]);
          if (data.evaluation) setEvaluation(data.evaluation);
          if (data.acoustic_telemetry) setAcousticTelemetry(data.acoustic_telemetry);
        }
      } catch (e) {
        console.error('WebSocket parse error', e);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      delete (window as any).__veylora_ws__;
    };

    return () => {
      ws.close();
    };
  }, [sessionId]);

  // Keep score history synchronized whenever evaluation updates (via WS or HTTP)
  useEffect(() => {
    if (evaluation?.risk_score !== undefined) {
      setScoreHistory(prev => {
        if (prev[prev.length - 1] === evaluation.risk_score) return prev;
        return [...prev.slice(-59), evaluation.risk_score];
      });
    }
  }, [evaluation?.risk_score]);

  const sendWebSocketMessage = (data: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  };

  const handleVerificationAction = async (payload: VerificationActionPayload) => {
    try {
      const res = await fetch(`http://localhost:8000/sessions/${sessionId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          action: payload.action,
          verification_method: payload.verification_method,
          verification_result: payload.verification_result,
          operator_id: payload.operator_id,
          operator_role: payload.operator_role,
          cosigner_id: payload.cosigner_id,
          cosigner_role: payload.cosigner_role,
          cosigner_token: payload.cosigner_token,
          notes: payload.notes
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (evaluation) {
          setEvaluation({
            ...evaluation,
            transaction_status: data.transaction_status,
            verification_status: data.verification_status,
            verification_details: data.verification_details
          });
        }
      } else {
        const err = await res.json();
        throw new Error(err?.detail?.message || err?.detail?.error || 'Action failed');
      }
    } catch (e) {
      console.error('Action record failed', e);
      throw e;
    }
  };

  const handleUpdateTransactionValue = async (value: number) => {
    sendWebSocketMessage({
      type: 'UPDATE_CONTEXT',
      context: { transaction_value: value }
    });
    if (evaluation) {
      setEvaluation({
        ...evaluation,
        transaction_value: value
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Out-of-Band Verification Modal (PRD §19 & §25) */}
      {verificationModalOpen && evaluation && (
        <VerificationModal
          evaluation={evaluation}
          transactionValue={evaluation.transaction_value}
          onClose={() => setVerificationModalOpen(false)}
          onSubmitAction={handleVerificationAction}
        />
      )}

      {/* Audio Ingestion & Scenarios Suite */}
      <AudioController sendWebSocketMessage={sendWebSocketMessage} />

      {/* Hero — Animated Risk Gauge */}
      {evaluation && (
        <div className="relative">
          <RiskGauge
            score={evaluation.risk_score}
            state={evaluation.risk_state}
            policy={evaluation.recommendation}
            reasons={evaluation.reasons}
            history={scoreHistory}
          />
          <button
            onClick={() => setTechnicalDrawerOpen(true)}
            className="absolute top-4 right-4 hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-alt)] shadow-xs transition-colors"
          >
            <Cpu className="w-3.5 h-3.5 text-blue-500" />
            <span>View Technical Details</span>
          </button>
        </div>
      )}

      {/* Four Signal Cards */}
      {evaluation && <SignalCards signals={evaluation.signals} />}

      {/* Two Columns: Live Conversation & Downstream Authorization Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ConversationPanel transcript={transcript} conversationState={conversationState} />
        </div>
        <div>
          {evaluation && (
            <TransactionCard
              status={evaluation.transaction_status}
              recommendation={evaluation.recommendation}
              verificationStatus={evaluation.verification_status}
              riskState={evaluation.risk_state}
              transactionValue={evaluation.transaction_value}
              onUpdateTransactionValue={handleUpdateTransactionValue}
              onVerify={() => {
                handleVerificationAction({ action: 'VERIFY_CALLER', notes: 'Operator initiated Out-of-Band verification' });
                setVerificationModalOpen(true);
              }}
              onApprove={() => {
                if (evaluation.risk_state === 'CRITICAL' && evaluation.verification_status !== 'VERIFIED_LEGITIMATE') {
                  setVerificationModalOpen(true);
                } else {
                  handleVerificationAction({ action: 'APPROVE', notes: 'Operator approved transfer' });
                }
              }}
              onReject={() => handleVerificationAction({ action: 'REJECT', notes: 'Operator permanently blocked transfer' })}
            />
          )}
        </div>
      </div>

      {/* Slide-out Technical Diagnostics Drawer */}
      <TechnicalDrawer />
    </div>
  );
};
