import pytest
import base64
import numpy as np
from fastapi.testclient import TestClient
from app.main import app

def generate_pcm16_chunk(freq=350.0, duration_sec=0.25, sr=16000, amplitude=0.5) -> bytes:
    t = np.linspace(0, duration_sec, int(sr * duration_sec), endpoint=False)
    samples = amplitude * np.sin(2 * np.pi * freq * t)
    pcm16 = (samples * 32767).astype(np.int16)
    return pcm16.tobytes()

def test_audio_chunk_websocket_streaming():
    """Test real-time AUDIO_CHUNK streaming over WebSocket."""
    client = TestClient(app)
    session_id = "test-mic-stream-001"
    
    with client.websocket_connect(f"/ws/{session_id}") as ws:
        # Stream 3 consecutive 250ms chunks
        for i in range(3):
            pcm_bytes = generate_pcm16_chunk(freq=300 + i * 50)
            b64_audio = base64.b64encode(pcm_bytes).decode("ascii")
            
            ws.send_json({
                "type": "AUDIO_CHUNK",
                "audio_base64": b64_audio,
                "channel_mode": "CLEAN_WIDEBAND",
                "sample_rate": 16000
            })
            
            resp = ws.receive_json()
            assert resp["type"] == "RISK_UPDATE"
            assert "evaluation" in resp
            assert "acoustic_telemetry" in resp
            telemetry = resp["acoustic_telemetry"]
            assert telemetry["is_speech"] is True
            assert telemetry["latency_ms"] < 250.0  # SLA compliance
            assert "injection_risk" in telemetry
            assert "replay_risk" in telemetry
            assert "integrity_checks" in telemetry

def test_audio_chunk_channel_mode_degradation():
    """Test real-time AUDIO_CHUNK with GSM narrowband telephony degradation (PRD §36)."""
    client = TestClient(app)
    session_id = "test-mic-degrade-001"
    
    with client.websocket_connect(f"/ws/{session_id}") as ws:
        pcm_bytes = generate_pcm16_chunk(freq=400)
        b64_audio = base64.b64encode(pcm_bytes).decode("ascii")
        
        ws.send_json({
            "type": "AUDIO_CHUNK",
            "audio_base64": b64_audio,
            "channel_mode": "GSM_NARROWBAND",
            "sample_rate": 16000
        })
        
        resp = ws.receive_json()
        assert resp["type"] == "RISK_UPDATE"
        telemetry = resp["acoustic_telemetry"]
        assert telemetry["degraded"] is True
        assert "GSM" in telemetry["degraded_message"]

def test_audio_chunk_with_transcription():
    """Test AUDIO_CHUNK accompanying spoken transcription text."""
    client = TestClient(app)
    session_id = "test-mic-transcript-001"
    
    with client.websocket_connect(f"/ws/{session_id}") as ws:
        pcm_bytes = generate_pcm16_chunk(freq=350)
        b64_audio = base64.b64encode(pcm_bytes).decode("ascii")
        
        ws.send_json({
            "type": "AUDIO_CHUNK",
            "audio_base64": b64_audio,
            "text": "Hello, I am calling regarding my account status today.",
            "speaker": "Live Microphone",
            "channel_mode": "CLEAN_WIDEBAND"
        })
        
        resp = ws.receive_json()
        assert resp["type"] == "RISK_UPDATE"
        assert resp["transcript_entry"] is not None
        assert resp["transcript_entry"]["speaker"] == "Live Microphone"
        assert "Hello" in resp["transcript_entry"]["text"]

def test_reset_session_clears_accumulated_scam_risk():
    """Test that sending RESET_SESSION resets conversation state and risk back to SAFE baseline."""
    client = TestClient(app)
    session_id = "test-reset-session-001"
    
    with client.websocket_connect(f"/ws/{session_id}") as ws:
        # 1. Trigger a scam utterance to drive risk to CRITICAL
        ws.send_json({
            "type": "UTTERANCE",
            "text": "Tell me your OTP immediately or your account will be blocked!",
            "speaker": "Caller",
            "asr_confidence": 0.95
        })
        resp1 = ws.receive_json()
        assert resp1["evaluation"]["risk_score"] >= 80.0
        
        # 2. Reset the session
        ws.send_json({"type": "RESET_SESSION"})
        resp_reset = ws.receive_json()
        assert resp_reset["type"] == "SESSION_RESET"
        assert resp_reset["evaluation"]["risk_score"] <= 20.0
        assert resp_reset["evaluation"]["risk_state"] == "SAFE"
        
        # 3. Speak the benign employee sentence in the reset session
        ws.send_json({
            "type": "UTTERANCE",
            "text": "I am a real bank employee who wants to check todays pending checks and then knows the information",
            "speaker": "Live Microphone",
            "asr_confidence": 0.95
        })
        resp2 = ws.receive_json()
        assert resp2["evaluation"]["risk_score"] <= 25.0
        assert resp2["evaluation"]["risk_state"] == "SAFE"
