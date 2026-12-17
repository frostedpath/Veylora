from typing import Dict, Any, List, Optional, Tuple
from ..models.schemas import (
    RiskState,
    PolicyAction,
    SignalDetail,
    SignalsSummary,
    RiskEvaluation,
    ContextInput
)

class ContextEngine:
    @staticmethod
    def calculate_context_risk(ctx: ContextInput) -> SignalDetail:
        """
        Calculates context risk based on:
        ContextRisk = 0.40 * TransactionValueRisk + 0.25 * CallerTrustRisk + 0.20 * CallOriginRisk + 0.15 * HistoricalRisk
        """
        # 1. Transaction Value Risk (normalized up to 25 Lakh)
        # 0 -> 0; 1 Lakh -> 40; 10 Lakh -> 70; 25 Lakh+ -> 100
        val = ctx.transaction_value
        if val <= 0:
            tx_risk = 0.0
        elif val < 100000:
            tx_risk = (val / 100000.0) * 40.0
        elif val < 1000000:
            tx_risk = 40.0 + ((val - 100000.0) / 900000.0) * 30.0
        else:
            tx_risk = min(100.0, 70.0 + ((val - 1000000.0) / 1500000.0) * 30.0)

        # 2. Caller Trust Risk
        trust_risk = 10.0 if ctx.caller_verified else 85.0

        # 3. Call Origin Risk
        origin = ctx.call_origin.lower()
        if origin == "known":
            origin_risk = 15.0
        elif origin == "spoofed":
            origin_risk = 95.0
        else: # unknown/unverified
            origin_risk = 70.0

        # 4. Historical Risk
        hist_risk = 90.0 if ctx.previous_fraud_alert else 20.0

        # Weighted calculation
        total_risk = (
            0.40 * tx_risk +
            0.25 * trust_risk +
            0.20 * origin_risk +
            0.15 * hist_risk
        )
        total_risk = round(min(100.0, max(0.0, total_risk)), 1)

        reasons = []
        if not ctx.caller_verified:
            reasons.append("Caller is not verified")
        if val >= 500000:
            reasons.append(f"High transaction value (₹{val:,.0f})")
        if origin in ["unknown", "spoofed"]:
            reasons.append(f"Unverified or anomalous call origin ({origin})")
        if ctx.previous_fraud_alert:
            reasons.append("Prior fraud alerts recorded for caller")

        reason_str = " + ".join(reasons) if reasons else "Standard low-risk profile"

        return SignalDetail(
            risk=total_risk,
            confidence=0.95,
            available=True,
            reason=reason_str
        )

class TemporalSmoother:
    def __init__(self, alpha: float = 0.6):
        self.alpha = alpha
        self.smoothed_score: Optional[float] = None

    def update(self, raw_score: float) -> float:
        """
        Asymmetric exponential moving average:
        Rises faster to catch sharp danger spikes, decays slower to preserve security state.
        """
        if self.smoothed_score is None:
            self.smoothed_score = raw_score
            return round(self.smoothed_score, 1)

        # Asymmetric smoothing: if rising, use higher alpha (0.75) for fast reaction
        effective_alpha = 0.75 if raw_score > self.smoothed_score else self.alpha

        self.smoothed_score = (effective_alpha * raw_score) + ((1.0 - effective_alpha) * self.smoothed_score)
        return round(self.smoothed_score, 1)

    def reset(self):
        self.smoothed_score = None

class PolicyEngine:
    @staticmethod
    def evaluate_policy(
        smoothed_risk: float,
        signals: SignalsSummary,
        active_intents: List[str]
    ) -> Tuple[RiskState, PolicyAction, List[str], str]:
        reasons: List[str] = []

        # Check for Critical Hard Override (Benign-Preamble Mitigation)
        high_severity_intents = {"OTP_CREDENTIAL_REQUEST", "FINANCIAL_TRANSFER"}
        urgency_authority = {"AUTHORITY_IMPERSONATION", "URGENCY_PRESSURE"}
        
        has_critical_intent = any(i in high_severity_intents for i in active_intents)
        has_urgency_or_auth = any(i in urgency_authority for i in active_intents)

        # Signal reason checks
        if signals.synthetic_voice.available and signals.synthetic_voice.risk >= 65:
            reasons.append("Synthetic/cloned voice indicators detected")
        if signals.injection.available and signals.injection.risk >= 60:
            reasons.append("Audio stream or replay anomaly identified")
        if "AUTHORITY_IMPERSONATION" in active_intents:
            reasons.append("Authority impersonation claim detected")
        if "FINANCIAL_TRANSFER" in active_intents:
            reasons.append("Financial transfer requested")
        if "OTP_CREDENTIAL_REQUEST" in active_intents:
            reasons.append("Credential or OTP request identified")
        if "URGENCY_PRESSURE" in active_intents:
            reasons.append("Urgency/psychological pressure tactics observed")
        if signals.context.available and signals.context.risk >= 65:
            if signals.context.reason:
                reasons.append(signals.context.reason)

        # Critical Override 1: Synthetic voice asking for credentials/transfer under pressure
        if (has_critical_intent and has_urgency_or_auth) and signals.synthetic_voice.risk >= 60:
            reasons.append("CRITICAL OVERRIDE: Synthetic voice asking for credentials/transfer under pressure")
            return RiskState.CRITICAL, PolicyAction.BLOCK_RECOMMENDED, reasons, "PAUSED"

        # Critical Override 2: Human Boiler-Room Scammer asking for credentials/transfer under coercive pressure (PRD §12 & §15)
        if (has_critical_intent and has_urgency_or_auth) and signals.intent.risk >= 68:
            reasons.append("CRITICAL OVERRIDE: Severe social engineering detected (credential harvesting / coercive urgency)")
            return RiskState.CRITICAL, PolicyAction.BLOCK_RECOMMENDED, reasons, "PAUSED"

        # Acoustic Override: High-confidence AI synthetic speech detected even if conversation is benign
        if signals.synthetic_voice.risk >= 80.0:
            reasons.append("ACOUSTIC OVERRIDE: High-confidence AI cloned voice detected")
            if smoothed_risk < 75.0:
                smoothed_risk = max(smoothed_risk, 76.0)

        # Standard Policy Bands
        if smoothed_risk < 30.0:
            state = RiskState.SAFE
            action = PolicyAction.ALLOW
            tx_status = "ACTIVE"
        elif smoothed_risk < 60.0:
            state = RiskState.CAUTION
            action = PolicyAction.WARN
            tx_status = "ACTIVE"
        elif smoothed_risk < 80.0:
            state = RiskState.SUSPICIOUS
            action = PolicyAction.VERIFY
            tx_status = "PAUSED"
        else:
            state = RiskState.CRITICAL
            action = PolicyAction.BLOCK_RECOMMENDED
            tx_status = "PAUSED"

        return state, action, reasons, tx_status

class RiskFusionEngine:
    def __init__(self, alpha: float = 0.6):
        self.smoother = TemporalSmoother(alpha=alpha)

    def fuse(
        self,
        session_id: str,
        signals: SignalsSummary,
        active_intents: Optional[List[str]] = None,
        context: Optional[ContextInput] = None
    ) -> RiskEvaluation:
        if active_intents is None:
            active_intents = []

        # Update context signal if context input is provided
        if context:
            signals.context = ContextEngine.calculate_context_risk(context)

        # Check layer availability and calculate weights
        # Base formula: 0.40 Voice + 0.15 Replay + 0.25 Intent + 0.20 Context
        weights = {
            "voice": 0.40 if signals.synthetic_voice.available else 0.0,
            "injection": 0.15 if signals.injection.available else 0.0,
            "intent": 0.25 if signals.intent.available else 0.0,
            "context": 0.20 if signals.context.available else 0.0,
        }
        total_available_weight = sum(weights.values())

        degraded = False
        degraded_message = None

        if total_available_weight < 0.99:
            degraded = True
            missing = [k for k, v in weights.items() if v == 0.0]
            degraded_message = f"PROTECTION DEGRADED: {', '.join(missing)} signal(s) offline"

        if total_available_weight == 0:
            # Full failure
            raw_risk = 50.0 # Unknown does not mean zero
            smoothed_risk = self.smoother.update(raw_risk)
            return RiskEvaluation(
                session_id=session_id,
                risk_score=smoothed_risk,
                risk_state=RiskState.SUSPICIOUS,
                signals=signals,
                recommendation=PolicyAction.VERIFY,
                reasons=["PROTECTION UNAVAILABLE: Detection pipeline offline"],
                degraded=True,
                degraded_message="PROTECTION UNAVAILABLE",
                transaction_status="PAUSED"
            )

        # Normalize weights across available signals
        w_voice = weights["voice"] / total_available_weight
        w_inj = weights["injection"] / total_available_weight
        w_int = weights["intent"] / total_available_weight
        w_ctx = weights["context"] / total_available_weight

        raw_fused = (
            w_voice * signals.synthetic_voice.risk +
            w_inj * signals.injection.risk +
            w_int * signals.intent.risk +
            w_ctx * signals.context.risk
        )

        # PRD §14 Multi-Signal Dominance Rule:
        # If any single attack vector reaches severe danger levels, it must not be diluted:
        if signals.synthetic_voice.risk >= 80.0:
            raw_fused = max(raw_fused, signals.synthetic_voice.risk * 0.90)
        if signals.intent.risk >= 70.0:
            raw_fused = max(raw_fused, signals.intent.risk * 0.92)
        if signals.injection.risk >= 75.0:
            raw_fused = max(raw_fused, signals.injection.risk * 0.90)

        smoothed_risk = self.smoother.update(raw_fused)

        risk_state, policy_action, reasons, tx_status = PolicyEngine.evaluate_policy(
            smoothed_risk, signals, active_intents
        )

        return RiskEvaluation(
            session_id=session_id,
            risk_score=smoothed_risk,
            risk_state=risk_state,
            signals=signals,
            recommendation=policy_action,
            reasons=reasons,
            degraded=degraded,
            degraded_message=degraded_message,
            transaction_status=tx_status,
            transaction_value=context.transaction_value if context else 0.0,
            caller_verified=context.caller_verified if context else False,
            call_origin=context.call_origin if context else "unknown"
        )
