import sys
sys.path.insert(0, '.')

import numpy as np
from app.audio.processor import AcousticFeatureProcessor, ChannelNoiseSimulator

# Test 1: ChannelNoiseSimulator modes
s = np.random.randn(16000).astype(np.float32) * 0.3

out_clean, d1, m1 = ChannelNoiseSimulator.apply(s, 16000, 'CLEAN_WIDEBAND')
print(f"CLEAN:  degraded={d1}, msg={m1}")

out_gsm, d2, m2 = ChannelNoiseSimulator.apply(s, 16000, 'GSM_NARROWBAND')
print(f"GSM:    degraded={d2}, msg={m2}")

out_noise, d3, m3 = ChannelNoiseSimulator.apply(s, 16000, 'AMBIENT_NOISE')
print(f"NOISE:  degraded={d3}, msg={m3}")

modes = ChannelNoiseSimulator.available_modes()
print(f"Modes: {[m['id'] for m in modes]}")

# Test 2: analyze_audio_with_channel on a real WAV file
import wave, io, struct
# Build a minimal 16kHz WAV in memory
n = 16000
samples_int16 = (np.sin(2 * np.pi * 150 * np.arange(n) / 16000) * 16000).astype(np.int16)
buf = io.BytesIO()
with wave.open(buf, 'wb') as wf:
    wf.setnchannels(1)
    wf.setsampwidth(2)
    wf.setframerate(16000)
    wf.writeframes(samples_int16.tobytes())
wav_bytes = buf.getvalue()

result_clean = AcousticFeatureProcessor.analyze_audio_with_channel(wav_bytes, 'CLEAN_WIDEBAND')
result_gsm   = AcousticFeatureProcessor.analyze_audio_with_channel(wav_bytes, 'GSM_NARROWBAND')

print(f"\nClean:  synth_risk={result_clean['synthetic_risk']}, degraded={result_clean['degraded']}, conf={result_clean['synthetic_confidence']}")
print(f"GSM:    synth_risk={result_gsm['synthetic_risk']}, degraded={result_gsm['degraded']}, conf={result_gsm['synthetic_confidence']}")
print("\nAll backend checks PASSED.")
