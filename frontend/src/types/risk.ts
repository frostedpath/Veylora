export type RiskState = 'SAFE' | 'CAUTION' | 'SUSPICIOUS' | 'CRITICAL';
export type PolicyAction = 'ALLOW' | 'WARN' | 'VERIFY' | 'BLOCK_RECOMMENDED';

export interface SignalDetail {
  risk: number;
  confidence: number;
  available: boolean;
  reason?: string;
  timestamp?: number;
}

export interface SignalsSummary {
  synthetic_voice: SignalDetail;
  injection: SignalDetail;
  intent: SignalDetail;
  context: SignalDetail;
}

export interface RiskEvaluation {
  session_id: string;
  risk_score: number;
  risk_state: RiskState;
  signals: SignalsSummary;
  recommendation: PolicyAction;
  reasons: string[];
  degraded: boolean;
  degraded_message?: string;
  transaction_status: string;
  verification_status?: string;
  verification_details?: {
    method?: string;
    result?: string;
    operator_id?: string;
    operator_role?: OperatorRole;
    dual_custody?: DualCustodySignature;
    notes?: string;
    timestamp?: number;
  };
  transaction_value?: number;
  caller_verified?: boolean;
  call_origin?: string;
  timestamp: number;
}

export type OperatorRole = 'L1_ANALYST' | 'L2_INVESTIGATOR' | 'SOC_SUPERVISOR';

export interface OperatorProfile {
  id: string;
  name: string;
  role: OperatorRole;
  badge: string;
  department: string;
  clearance_level: string;
  avatar_initials: string;
}

export interface DualCustodySignature {
  enforced: boolean;
  primary_operator: {
    id: string;
    role: OperatorRole;
  };
  cosigner: {
    id: string;
    role: OperatorRole;
    token: string;
  };
  dual_custody_timestamp: number;
  regulatory_mandate?: string;
}

export interface VerificationActionPayload {
  action: 'VERIFY_CALLER' | 'APPROVE' | 'OVERRIDE' | 'REJECT' | 'VERIFY_SUCCESS' | 'VERIFY_FAILED';
  verification_method?: string;
  verification_result?: string;
  operator_id?: string;
  operator_role?: OperatorRole;
  cosigner_id?: string;
  cosigner_role?: OperatorRole;
  cosigner_token?: string;
  notes?: string;
}

export interface ConversationState {
  session_id: string;
  utterance_count: number;
  current_stage: string;
  stage_level: number;
  attack_narrative: string;
  cumulative_intent_risk: number;
  intent_confidence: number;
  intent_reason: string;
  active_intents: string[];
  detected_language: string;
}

export interface TranscriptEntry {
  timestamp: number;
  speaker: string;
  text: string;
  intents: string[];
  stage?: string;
  language?: string;
}

export interface IntegrityChecks {
  duplicate_windows: boolean;
  repeated_audio: boolean;
  loop_artifacts: boolean;
  digital_discontinuity: boolean;
  codec_anomaly: boolean;
  comb_filtering: boolean;
}

export interface AcousticTelemetry {
  spectral_flatness: number;
  rolloff_hz: number;
  hnr_db: number;
  latency_ms: number;
  is_speech: boolean;
  vad_speech_ratio?: number;
  synthetic_reason?: string;
  injection_reason?: string;
  replay_risk?: number;
  stream_integrity_risk?: number;
  injection_risk?: number;
  integrity_checks?: IntegrityChecks;
  explicit_limitation?: string;
}

export interface AuditEvent {
  event_id: string;
  session_id: string;
  event_type: string;
  timestamp: number;
  risk_score: number;
  risk_state: string;
  policy_recommendation: string;
  reasons: string[];
  metadata: Record<string, any>;
  prev_hash: string;
  current_hash: string;
}

export interface AuditVerificationResult {
  is_valid: boolean;
  tampered_event_id: string | null;
  total_events: number;
  last_hash: string;
}
