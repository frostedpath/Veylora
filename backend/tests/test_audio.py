import pytest
import numpy as np
import io
import wave
from app.audio.processor import AcousticFeatureProcessor

def generate_test_wav(freq: float = 440.0, duration: float = 1.0, sr: int = 16000, add_noise: bool = False) -> bytes:
    t = np.linspace(0, duration, int(sr * duration), endpoint=False)
    sig = 0.5 * np.sin(2 * np.pi * freq * t)
    if add_noise:
        sig += 0.05 * np.random.randn(len(t))
    sig_int16 = (sig * 32767).astype(np.int16)

    buf = io.BytesIO()
    with wave.open(buf, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(sig_int16.tobytes())
    return buf.getvalue()

def test_bytes_to_audio_array():
    wav_bytes = generate_test_wav(440.0, 0.5, 16000)
    samples, sr = AcousticFeatureProcessor.bytes_to_audio_array(wav_bytes)
    assert len(samples) > 0
    assert sr == 16000
    assert np.max(np.abs(samples)) <= 1.0

def test_analyze_sine_wave():
    wav_bytes = generate_test_wav(440.0, 1.0, 16000)
    res = AcousticFeatureProcessor.analyze_audio(wav_bytes)
    assert res["is_speech"] is True
    assert "latency_ms" in res
    assert "spectral_flatness" in res
    assert "synthetic_risk" in res
    assert 0.0 <= res["synthetic_risk"] <= 100.0
    assert 0.0 <= res["injection_risk"] <= 100.0

def test_analyze_silence():
    silent_bytes = np.zeros(16000, dtype=np.int16).tobytes()
    res = AcousticFeatureProcessor.analyze_audio(silent_bytes)
    assert res["is_speech"] is False
    assert res["synthetic_risk"] <= 15.0
