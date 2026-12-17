import pytest
import numpy as np
from app.audio.stream_integrity import StreamIntegrityAnalyzer
from app.audio.processor import AcousticFeatureProcessor

def generate_tone(freq=440.0, duration_sec=0.25, sr=16000, amplitude=0.4):
    t = np.linspace(0, duration_sec, int(sr * duration_sec), endpoint=False)
    # Natural decaying envelope
    envelope = np.exp(-t * 2)
    return (amplitude * envelope * np.sin(2 * np.pi * freq * t)).astype(np.float32)

def test_clean_speech_passes_integrity_checks():
    """PRD §11: Continuous natural audio without loops or step discontinuities passes cleanly."""
    analyzer = StreamIntegrityAnalyzer()
    
    # 4 consecutive unique windows with changing pitch
    res = None
    for f in [300, 350, 400, 450]:
        chunk = generate_tone(freq=f)
        res = analyzer.analyze_chunk(chunk, sr=16000, rolloff_hz=6000.0)
    
    assert res is not None
    assert res["stream_integrity_risk"] < 20.0
    assert not res["integrity_checks"]["duplicate_windows"]
    assert not res["integrity_checks"]["digital_discontinuity"]
    assert not res["integrity_checks"]["loop_artifacts"]
    assert "PRD §11.4" in res["explicit_limitation"]

def test_duplicate_windows_detection():
    """PRD §11.2: Unusually identical consecutive windows (Pearson r > 0.96) must be flagged."""
    analyzer = StreamIntegrityAnalyzer()
    chunk = generate_tone(freq=500)
    
    # Window 1
    analyzer.analyze_chunk(chunk, sr=16000)
    # Window 2: Exact identical duplicate (e.g. frozen virtual mic or soundboard replay)
    res2 = analyzer.analyze_chunk(chunk, sr=16000)
    
    assert res2["integrity_checks"]["duplicate_windows"] is True
    assert res2["stream_integrity_risk"] >= 75.0
    assert any("Duplicate audio windows detected" in r for r in res2["reasons"])

def test_digital_discontinuity_detection():
    """PRD §11.2: Abrupt sample-level step discontinuities inconsistent with vocal tract physics must be flagged."""
    analyzer = StreamIntegrityAnalyzer()
    chunk = generate_tone(freq=300)
    # Introduce an instantaneous step jump of 0.85
    chunk[len(chunk) // 2] = chunk[len(chunk) // 2 - 1] + 0.85
    
    res = analyzer.analyze_chunk(chunk, sr=16000)
    assert res["integrity_checks"]["digital_discontinuity"] is True
    assert res["stream_integrity_risk"] >= 40.0
    assert any("discontinuity detected" in r for r in res["reasons"])

def test_loop_artifacts_detection():
    """PRD §11.2: Periodic looping of audio frames must trigger loop artifact detection."""
    analyzer = StreamIntegrityAnalyzer(max_history_windows=12)
    
    # Create two alternating chunks representing a short loop buffer
    chunk_a = generate_tone(freq=250)
    chunk_b = generate_tone(freq=500)
    
    res = None
    for _ in range(3):
        analyzer.analyze_chunk(chunk_a, sr=16000)
        res = analyzer.analyze_chunk(chunk_b, sr=16000)
        
    assert res is not None
    # Periodic matches should trigger loop_artifacts or repeated_audio
    assert res["integrity_checks"]["loop_artifacts"] is True or res["integrity_checks"]["repeated_audio"] is True
    assert res["stream_integrity_risk"] >= 50.0

def test_injection_risk_formula_prd_11_3():
    """PRD §11.3: InjectionRisk = max(ReplayRisk, StreamIntegrityRisk)."""
    analyzer = StreamIntegrityAnalyzer()
    chunk = generate_tone(freq=440)
    res = analyzer.analyze_chunk(chunk, sr=16000)
    
    expected_max = max(res["replay_risk"], res["stream_integrity_risk"])
    assert res["injection_risk"] == expected_max

def test_acoustic_feature_processor_integration():
    """Verify AcousticFeatureProcessor returns Layer 2 telemetry."""
    chunk = generate_tone(freq=440)
    raw_bytes = (chunk * 32767).astype(np.int16).tobytes()
    
    res = AcousticFeatureProcessor.analyze_audio(raw_bytes)
    assert "replay_risk" in res
    assert "stream_integrity_risk" in res
    assert "integrity_checks" in res
    assert "explicit_limitation" in res
    assert res["injection_risk"] >= 5.0
