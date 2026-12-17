import pytest
from fastapi.testclient import TestClient
from app.main import app, sessions_db, audit_ledger
from app.models.schemas import RiskEvaluation, SignalsSummary, SignalDetail, RiskState, PolicyAction

client = TestClient(app)

def test_get_rbac_operators():
    """Verify that all certified SOC operator profiles are exposed."""
    response = client.get("/api/rbac/operators")
    assert response.status_code == 200
    operators = response.json()
    assert len(operators) >= 3
    roles = [op["role"] for op in operators]
    assert "L1_ANALYST" in roles
    assert "L2_INVESTIGATOR" in roles
    assert "SOC_SUPERVISOR" in roles

def test_generate_rbac_token():
    """Verify cryptographic dual-custody supervisor token generation."""
    response = client.post("/api/rbac/generate-token", json={"operator_id": "OP-SUPV-09", "action_ref": "TEST_RELEASE"})
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "SUCCESS"
    assert data["token"].startswith("SUPV-AUTH-")
    assert data["token"].endswith("-SEC")
    assert data["operator_id"] == "OP-SUPV-09"

def test_l1_analyst_blocked_from_unilateral_critical_release():
    """PRD §26: L1 Analyst cannot unilaterally approve a high-value transfer under CRITICAL risk."""
    session_id = "SES-RBAC-TEST-01"
    # Create session
    client.post("/sessions", json={"caller_id": "High Value Caller", "context": {"transaction_value": 2500000.0}})
    
    # Force CRITICAL risk evaluation
    sessions_db[session_id] = {
        "session_id": session_id,
        "caller_id": "High Value Caller",
        "context": {"transaction_value": 2500000.0},
        "transaction_status": "PAUSED",
        "verification_status": "UNVERIFIED",
        "latest_evaluation": RiskEvaluation(
            session_id=session_id,
            risk_score=94.0,
            risk_state=RiskState.CRITICAL,
            signals=SignalsSummary(
                synthetic_voice=SignalDetail(risk=92.0, confidence=0.98),
                injection=SignalDetail(risk=10.0, confidence=0.9),
                intent=SignalDetail(risk=95.0, confidence=0.95),
                context=SignalDetail(risk=80.0, confidence=0.9)
            ),
            recommendation=PolicyAction.BLOCK_RECOMMENDED,
            reasons=["Severe synthetic voice probability", "OTP extraction detected"],
            degraded=False,
            transaction_status="PAUSED",
            transaction_value=2500000.0
        )
    }

    # Attempt unilateral approval by L1 Analyst
    payload = {
        "session_id": session_id,
        "action": "APPROVE",
        "operator_id": "OP-L1-01",
        "operator_role": "L1_ANALYST",
        "notes": "Attempting unilateral junior approval without supervisor"
    }
    response = client.post(f"/sessions/{session_id}/action", json=payload)
    assert response.status_code == 403
    err = response.json()["detail"]
    assert err["error"] == "DUAL_CUSTODY_REQUIRED"

def test_l1_analyst_self_cosigning_blocked():
    """PRD §26: Operator cannot act as their own co-signer."""
    session_id = "SES-RBAC-TEST-02"
    sessions_db[session_id] = {
        "session_id": session_id,
        "caller_id": "High Value Caller",
        "context": {"transaction_value": 2500000.0},
        "transaction_status": "PAUSED",
        "latest_evaluation": RiskEvaluation(
            session_id=session_id,
            risk_score=94.0,
            risk_state=RiskState.CRITICAL,
            signals=SignalsSummary(
                synthetic_voice=SignalDetail(risk=92.0, confidence=0.98),
                injection=SignalDetail(risk=10.0, confidence=0.9),
                intent=SignalDetail(risk=95.0, confidence=0.95),
                context=SignalDetail(risk=80.0, confidence=0.9)
            ),
            recommendation=PolicyAction.BLOCK_RECOMMENDED,
            reasons=["Severe threat"],
            degraded=False,
            transaction_status="PAUSED",
            transaction_value=2500000.0
        )
    }

    payload = {
        "session_id": session_id,
        "action": "APPROVE",
        "operator_id": "OP-L1-01",
        "operator_role": "L1_ANALYST",
        "cosigner_id": "OP-L1-01",
        "cosigner_role": "L1_ANALYST",
        "cosigner_token": "SUPV-AUTH-FAKE-SEC"
    }
    response = client.post(f"/sessions/{session_id}/action", json=payload)
    assert response.status_code == 403
    err = response.json()["detail"]
    assert err["error"] == "SELF_APPROVAL_PROHIBITED"

def test_l1_analyst_with_supervisor_cosign_succeeds():
    """PRD §26: L1 Analyst with authorized Supervisor co-sign successfully unlocks wire."""
    session_id = "SES-RBAC-TEST-03"
    sessions_db[session_id] = {
        "session_id": session_id,
        "caller_id": "High Value Caller",
        "context": {"transaction_value": 2500000.0},
        "transaction_status": "PAUSED",
        "latest_evaluation": RiskEvaluation(
            session_id=session_id,
            risk_score=94.0,
            risk_state=RiskState.CRITICAL,
            signals=SignalsSummary(
                synthetic_voice=SignalDetail(risk=92.0, confidence=0.98),
                injection=SignalDetail(risk=10.0, confidence=0.9),
                intent=SignalDetail(risk=95.0, confidence=0.95),
                context=SignalDetail(risk=80.0, confidence=0.9)
            ),
            recommendation=PolicyAction.BLOCK_RECOMMENDED,
            reasons=["Severe threat"],
            degraded=False,
            transaction_status="PAUSED",
            transaction_value=2500000.0
        )
    }

    payload = {
        "session_id": session_id,
        "action": "VERIFY_SUCCESS",
        "verification_method": "OUT_OF_BAND_PHONE",
        "verification_result": "SUCCESS_VERIFIED",
        "operator_id": "OP-L1-01",
        "operator_role": "L1_ANALYST",
        "cosigner_id": "OP-SUPV-09",
        "cosigner_role": "SOC_SUPERVISOR",
        "cosigner_token": "SUPV-AUTH-8921A-SEC",
        "notes": "Legitimate wire confirmed via cellular dial-back; supervisor co-signed."
    }
    response = client.post(f"/sessions/{session_id}/action", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "SUCCESS"
    assert data["transaction_status"] == "APPROVED"
    assert data["verification_status"] == "VERIFIED_LEGITIMATE"
    assert data["verification_details"]["dual_custody"]["enforced"] is True
    assert data["verification_details"]["dual_custody"]["cosigner"]["id"] == "OP-SUPV-09"
    assert data["verification_details"]["dual_custody"]["cosigner"]["role"] == "SOC_SUPERVISOR"

def test_emergency_fraud_block_allowed_for_any_operator():
    """Security Principle: Any analyst (even junior L1) can immediately block fraud without dual-custody."""
    session_id = "SES-RBAC-TEST-04"
    sessions_db[session_id] = {
        "session_id": session_id,
        "caller_id": "Impersonator",
        "context": {"transaction_value": 5000000.0},
        "transaction_status": "PAUSED",
        "latest_evaluation": RiskEvaluation(
            session_id=session_id,
            risk_score=98.0,
            risk_state=RiskState.CRITICAL,
            signals=SignalsSummary(
                synthetic_voice=SignalDetail(risk=98.0, confidence=0.99),
                injection=SignalDetail(risk=20.0, confidence=0.9),
                intent=SignalDetail(risk=99.0, confidence=0.99),
                context=SignalDetail(risk=90.0, confidence=0.9)
            ),
            recommendation=PolicyAction.BLOCK_RECOMMENDED,
            reasons=["Confirmed AI Voice clone"],
            degraded=False,
            transaction_status="PAUSED",
            transaction_value=5000000.0
        )
    }

    # Emergency Fraud Block by L1 Analyst alone
    payload = {
        "session_id": session_id,
        "action": "VERIFY_FAILED",
        "verification_method": "OUT_OF_BAND_PHONE",
        "verification_result": "FAILED_FRAUD_CONFIRMED",
        "operator_id": "OP-L1-01",
        "operator_role": "L1_ANALYST",
        "notes": "Emergency wire freeze: Registered customer confirmed fraud"
    }
    response = client.post(f"/sessions/{session_id}/action", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "SUCCESS"
    assert data["transaction_status"] == "BLOCKED"
    assert data["verification_status"] == "VERIFIED_FRAUD"

def test_compliance_certificate_includes_dual_custody():
    """PRD §34: Compliance certificate reflects RBI Dual-Custody compliance."""
    response = client.get("/api/audit/compliance-certificate")
    assert response.status_code == 200
    cert = response.json()
    clauses = [item["clause"] for item in cert["regulatory_compliance_matrix"]]
    assert any("Dual-Custody" in c for c in clauses)
