import pytest
from app.audit.ledger import AuditLedger
from app.engine.risk_fusion import RiskFusionEngine, ContextEngine
from app.models.schemas import SignalsSummary, SignalDetail, ContextInput, RiskState, PolicyAction
from app.models.intent_detector import MultilingualIntentDetector
import os

def test_audit_ledger_hash_integrity():
    test_db = "test_audit.db"
    if os.path.exists(test_db):
        os.remove(test_db)
    
    ledger = AuditLedger(test_db)
    ledger.append_event("EVT-1", "SES-1", "START", 10.0, "SAFE", "ALLOW", ["Init"], {})
    ledger.append_event("EVT-2", "SES-1", "ALERT", 85.0, "CRITICAL", "BLOCK_RECOMMENDED", ["High Risk"], {})
    
    is_valid, tampered_id, count = ledger.verify_integrity()
    assert is_valid is True
    assert count == 2

    # Tamper simulation
    ledger.tamper_event_for_demo("EVT-1", 99.0)
    is_valid_tampered, tampered_id, _ = ledger.verify_integrity()
    assert is_valid_tampered is False
    assert tampered_id == "EVT-1"

    try:
        if os.path.exists(test_db):
            os.remove(test_db)
    except Exception:
        pass

def test_intent_detection_and_code_switch():
    text = "Sir OTP bata do, urgent transfer karna hai 25 lakh"
    intents = MultilingualIntentDetector.detect_intents(text)
    intent_names = [i for i, _ in intents]
    
    assert "OTP_CREDENTIAL_REQUEST" in intent_names
    assert "FINANCIAL_TRANSFER" in intent_names
    assert "URGENCY_PRESSURE" in intent_names

def test_risk_fusion_and_policy():
    engine = RiskFusionEngine(alpha=0.6)
    ctx = ContextInput(caller_verified=False, transaction_value=2500000.0, call_origin="unknown")
    ctx_sig = ContextEngine.calculate_context_risk(ctx)
    
    signals = SignalsSummary(
        synthetic_voice=SignalDetail(risk=90.0, confidence=0.95),
        injection=SignalDetail(risk=70.0, confidence=0.90),
        intent=SignalDetail(risk=95.0, confidence=0.92),
        context=ctx_sig
    )

    eval_result = engine.fuse("TEST-SES", signals, ["OTP_CREDENTIAL_REQUEST", "FINANCIAL_TRANSFER", "URGENCY_PRESSURE"], ctx)
    assert eval_result.risk_state == RiskState.CRITICAL
    assert eval_result.recommendation == PolicyAction.BLOCK_RECOMMENDED
    assert eval_result.transaction_status == "PAUSED"

def test_human_scammer_detected_even_with_genuine_voice():
    """Verify that a human scammer (synthetic_risk=10%) attempting credential extraction triggers CRITICAL."""
    engine = RiskFusionEngine(alpha=0.6)
    ctx = ContextInput(caller_verified=False, transaction_value=0.0, call_origin="unknown")
    ctx_sig = ContextEngine.calculate_context_risk(ctx)
    
    # Human voice: synthetic risk is low (10%), injection is low (8%)
    signals = SignalsSummary(
        synthetic_voice=SignalDetail(risk=10.0, confidence=0.95),
        injection=SignalDetail(risk=8.0, confidence=0.92),
        intent=SignalDetail(risk=92.0, confidence=0.94),
        context=ctx_sig
    )
    
    eval_result = engine.fuse("HUMAN-SCAMMER-SES", signals, ["OTP_CREDENTIAL_REQUEST", "URGENCY_PRESSURE"], ctx)
    # The human social-engineering override must trigger CRITICAL/BLOCK
    assert eval_result.risk_state == RiskState.CRITICAL
    assert eval_result.recommendation == PolicyAction.BLOCK_RECOMMENDED
    assert eval_result.risk_score >= 80.0
    assert any("Severe social engineering" in r for r in eval_result.reasons)

def test_ai_voice_detected_even_with_benign_intent():
    """Verify that high synthetic risk (e.g. 88%) is flagged even if conversation words are benign."""
    engine = RiskFusionEngine(alpha=0.6)
    ctx = ContextInput(caller_verified=True, transaction_value=0.0, call_origin="known")
    ctx_sig = ContextEngine.calculate_context_risk(ctx)
    
    signals = SignalsSummary(
        synthetic_voice=SignalDetail(risk=88.0, confidence=0.96),
        injection=SignalDetail(risk=12.0, confidence=0.90),
        intent=SignalDetail(risk=10.0, confidence=0.95),
        context=ctx_sig
    )
    
    eval_result = engine.fuse("AI-CLONE-SES", signals, ["BENIGN_CONVERSATION"], ctx)
    assert eval_result.risk_score >= 70.0
    assert eval_result.risk_state in [RiskState.SUSPICIOUS, RiskState.CRITICAL]
    assert any("AI cloned voice" in r for r in eval_result.reasons)

def test_http_utterance_endpoint():
    """Verify that HTTP POST /sessions/{session_id}/utterance analyzes fraud phrases and updates state."""
    from fastapi.testclient import TestClient
    from app.main import app
    client = TestClient(app)
    
    session_id = "HTTP-TEST-SES"
    payload = {
        "text": "kya aap mujhe OTP bata sakte hain aapka transaction Rs 2 lakh ka hai 6 digit ka OTP batana hoga",
        "speaker": "Live Microphone"
    }
    resp = client.post(f"/sessions/{session_id}/utterance", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["evaluation"]["risk_score"] >= 85.0
    assert data["evaluation"]["risk_state"] == "CRITICAL"
    assert "OTP_CREDENTIAL_REQUEST" in data["conversation_state"]["active_intents"]
    assert data["transcript_entry"]["stage"] == "CREDENTIAL_EXTRACTION"

def test_mandatory_authorization_gate_and_verification():
    """Verify PRD §19 Mandatory Authorization Gate interlock and cryptographic audit logging."""
    from fastapi.testclient import TestClient
    from app.main import app, audit_ledger
    client = TestClient(app)

    session_id = "GATE-TEST-SES-001"
    # 1. Initialize session
    client.post("/sessions", json={"caller_id": "Director General", "context": {"caller_verified": False, "transaction_value": 2500000.0}})

    # 2. Initiate Out-of-Band verification
    oob_resp = client.post(f"/sessions/{session_id}/action", json={
        "session_id": session_id,
        "action": "VERIFY_CALLER",
        "verification_method": "OUT_OF_BAND_PHONE",
        "verification_result": "PENDING",
        "operator_id": "SOC-Lead-09",
        "notes": "Triggering secondary callback to registered device +91 98765-XXXXX"
    })
    assert oob_resp.status_code == 200
    oob_data = oob_resp.json()
    assert oob_data["transaction_status"] == "PAUSED"
    assert oob_data["verification_status"] == "PENDING_OOB"
    assert "ledger_event_id" in oob_data

    # 3. Simulate Fraud Confirmation from callback
    block_resp = client.post(f"/sessions/{session_id}/action", json={
        "session_id": session_id,
        "action": "VERIFY_FAILED",
        "verification_method": "OUT_OF_BAND_PHONE",
        "verification_result": "FAILED",
        "operator_id": "SOC-Lead-09",
        "notes": "Registered account holder answered callback and confirmed they did NOT initiate transfer"
    })
    assert block_resp.status_code == 200
    block_data = block_resp.json()
    assert block_data["transaction_status"] == "BLOCKED"
    assert block_data["verification_status"] == "VERIFIED_FRAUD"

    # 4. Verify cryptographic chain integrity
    is_valid, _, _ = audit_ledger.verify_integrity()
    assert is_valid is True

