from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from enum import Enum
import time

class RiskState(str, Enum):
    SAFE = "SAFE"
    CAUTION = "CAUTION"
    SUSPICIOUS = "SUSPICIOUS"
    CRITICAL = "CRITICAL"

class PolicyAction(str, Enum):
    ALLOW = "ALLOW"
    WARN = "WARN"
    VERIFY = "VERIFY"
    BLOCK_RECOMMENDED = "BLOCK_RECOMMENDED"

class OperatorRole(str, Enum):
    L1_ANALYST = "L1_ANALYST"
    L2_INVESTIGATOR = "L2_INVESTIGATOR"
    SOC_SUPERVISOR = "SOC_SUPERVISOR"

class OperatorProfile(BaseModel):
    id: str
    name: str
    role: OperatorRole
    badge: str
    department: str
    clearance_level: str
    avatar_initials: str

class DualCustodySignature(BaseModel):
    operator_id: str
    operator_role: OperatorRole
    cosigner_id: str
    cosigner_role: OperatorRole
    cosigner_token: str
    approval_reason: str
    timestamp: float = Field(default_factory=time.time)

class SignalDetail(BaseModel):
    risk: float = Field(default=0.0, ge=0.0, le=100.0)
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    available: bool = True
    reason: Optional[str] = None
    timestamp: float = Field(default_factory=time.time)

class SignalsSummary(BaseModel):
    synthetic_voice: SignalDetail
    injection: SignalDetail
    intent: SignalDetail
    context: SignalDetail

class IntentEvent(BaseModel):
    intent: str
    confidence: float
    timestamp: float = Field(default_factory=time.time)
    utterance: Optional[str] = None

class ContextInput(BaseModel):
    caller_verified: bool = False
    transaction_value: float = 0.0
    call_origin: str = "unknown" # e.g. "known", "unknown", "spoofed"
    previous_fraud_alert: bool = False

class RiskEvaluation(BaseModel):
    session_id: str
    risk_score: float = Field(ge=0.0, le=100.0)
    risk_state: RiskState
    signals: SignalsSummary
    recommendation: PolicyAction
    reasons: List[str] = []
    degraded: bool = False
    degraded_message: Optional[str] = None
    transaction_status: str = "ACTIVE" # ACTIVE, PAUSED, BLOCKED, APPROVED
    transaction_value: Optional[float] = 0.0
    caller_verified: Optional[bool] = False
    call_origin: Optional[str] = "unknown"
    timestamp: float = Field(default_factory=time.time)
