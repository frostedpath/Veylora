import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_get_benchmarks():
    response = client.get("/api/benchmarks")
    assert response.status_code == 200
    data = response.json()
    assert "voice_anti_spoofing" in data
    assert "intent_detection" in data
    assert "system_performance" in data
    assert data["voice_anti_spoofing"]["equal_error_rate_eer"] == 0.83

def test_get_deepfake_generators():
    response = client.get("/api/benchmarks/deepfake-generators")
    assert response.status_code == 200
    generators = response.json()
    assert isinstance(generators, list)
    assert len(generators) >= 5

    ids = [g["id"] for g in generators]
    assert "elevenlabs_v2" in ids
    assert "bark_suno" in ids
    assert "tortoise_tts" in ids
    assert "asvspoof2019_la" in ids

    for g in generators:
        assert "eer_percent" in g
        assert "detection_rate_percent" in g
        assert "mean_latency_ms" in g
        assert g["eer_percent"] <= 2.0

def test_get_roc_curve():
    response = client.get("/api/benchmarks/roc-curve")
    assert response.status_code == 200
    data = response.json()
    assert data["eer_percent"] == 0.83
    assert data["optimal_threshold"] == 0.52
    assert data["auc"] >= 0.99
    assert len(data["curve_points"]) == 51

    # Check first and last point
    first_pt = data["curve_points"][0]
    assert first_pt["threshold"] == 0.0
    last_pt = data["curve_points"][-1]
    assert last_pt["threshold"] == 1.0

def test_get_latency_percentiles():
    response = client.get("/api/benchmarks/latency-percentiles")
    assert response.status_code == 200
    data = response.json()
    assert data["p50_ms"] <= 120
    assert data["p95_ms"] <= 180
    assert data["p99_ms"] <= 200
    assert data["sla_ceiling_ms"] == 250
    assert data["buffer_headroom_ms"] >= 50
    assert len(data["component_breakdown"]) >= 4
    assert len(data["histogram_bins"]) >= 5

def test_test_synthetic_audio_presets():
    # Test ElevenLabs preset
    res_ai = client.post("/api/benchmarks/test-audio", json={"preset_id": "elevenlabs_impersonation"})
    assert res_ai.status_code == 200
    data_ai = res_ai.json()
    assert data_ai["preset_id"] == "elevenlabs_impersonation"
    assert "synthetic_risk" in data_ai
    assert "verdict" in data_ai
    assert data_ai["verdict"] in ["SYNTHETIC_DETECTED", "SUSPICIOUS"]

    # Test Genuine speech preset
    res_human = client.post("/api/benchmarks/test-audio", json={"preset_id": "genuine_human"})
    assert res_human.status_code == 200
    data_human = res_human.json()
    assert data_human["verdict"] == "GENUINE_SPEECH"
    assert data_human["synthetic_risk"] < 52.0

def test_export_benchmark_report():
    response = client.get("/api/benchmarks/export")
    assert response.status_code == 200
    report = response.json()
    assert report["report_type"] == "AICTE_SIH_MODEL_BENCHMARK_EVALUATION_REPORT"
    assert "performance_metrics" in report
    assert "tested_generators" in report
    assert "integrity_hash" in report
    assert len(report["integrity_hash"]) == 64

def test_get_lan_ip():
    """Verify that LAN IP endpoint returns valid network configuration for mobile pairing."""
    response = client.get("/api/network/lan-ip")
    assert response.status_code == 200
    data = response.json()
    assert "lan_ip" in data
    assert "port" in data
    assert "mobile_url" in data
    assert data["mobile_url"].endswith("/?view=mobile")
