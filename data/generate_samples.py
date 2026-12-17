"""
VEYLORA — Test Audio WAV Sample Generator
Generates calibrated 16kHz mono PCM WAV files for the 4 demonstration scenarios.

Uses harmonic synthesis with formant shaping to create distinct acoustic signatures:
- Scenario A (Genuine): Natural speech-like harmonics, clean wideband
- Scenario B (AI Impersonation): Flat spectral profile, robotic HNR, vocoder artifacts
- Scenario C (Hindi KYC Phishing): Moderate synthesis + telephony narrowband character
- Scenario D (Kannada Emergency): Aggressive synthesis + injection artifacts

Each file is ~4 seconds at 16kHz sample rate.
"""

import os
import struct
import math
import random

SAMPLE_RATE = 16000
DURATION_SEC = 4.0
NUM_SAMPLES = int(SAMPLE_RATE * DURATION_SEC)

OUTPUT_DIR = os.path.dirname(os.path.abspath(__file__))


def write_wav(filepath: str, samples: list, sample_rate: int = SAMPLE_RATE):
    """Writes a list of float [-1.0, 1.0] samples as 16-bit PCM WAV."""
    num = len(samples)
    data_size = num * 2  # 16-bit = 2 bytes per sample
    file_size = 36 + data_size

    with open(filepath, 'wb') as f:
        # RIFF header
        f.write(b'RIFF')
        f.write(struct.pack('<I', file_size))
        f.write(b'WAVE')
        # fmt chunk
        f.write(b'fmt ')
        f.write(struct.pack('<I', 16))       # chunk size
        f.write(struct.pack('<H', 1))        # PCM format
        f.write(struct.pack('<H', 1))        # mono
        f.write(struct.pack('<I', sample_rate))
        f.write(struct.pack('<I', sample_rate * 2))  # byte rate
        f.write(struct.pack('<H', 2))        # block align
        f.write(struct.pack('<H', 16))       # bits per sample
        # data chunk
        f.write(b'data')
        f.write(struct.pack('<I', data_size))
        for s in samples:
            clamped = max(-1.0, min(1.0, s))
            f.write(struct.pack('<h', int(clamped * 32767)))

    print(f"  [OK] Written: {filepath} ({num} samples, {num / sample_rate:.1f}s)")


def generate_harmonics(freq: float, harmonics: list, duration: float = DURATION_SEC) -> list:
    """Generates a signal with fundamental + weighted harmonics."""
    samples = []
    for i in range(int(SAMPLE_RATE * duration)):
        t = i / SAMPLE_RATE
        val = 0.0
        for h_num, h_amp in harmonics:
            val += h_amp * math.sin(2 * math.pi * freq * h_num * t)
        samples.append(val)
    return samples


def apply_amplitude_envelope(samples: list, attack: float = 0.1, decay: float = 0.3) -> list:
    """Applies attack-sustain-release envelope for natural speech bursts."""
    n = len(samples)
    attack_n = int(attack * SAMPLE_RATE)
    decay_n = int(decay * SAMPLE_RATE)
    result = []
    for i, s in enumerate(samples):
        if i < attack_n:
            env = i / max(1, attack_n)
        elif i > n - decay_n:
            env = (n - i) / max(1, decay_n)
        else:
            env = 1.0
        result.append(s * env)
    return result


def add_noise(samples: list, snr_linear: float = 0.02) -> list:
    """Adds Gaussian white noise at specified level."""
    return [s + random.gauss(0, snr_linear) for s in samples]


def apply_bandpass_telephony(samples: list, low_hz: float = 300.0, high_hz: float = 3400.0) -> list:
    """Crude time-domain bandpass simulation for telephony narrowband effect."""
    # Simple moving average as low-pass, combined with high-pass differencing
    # This is a demonstrative approximation, not a true filter
    n = len(samples)
    # Low-pass: moving average with window size based on high_hz cutoff
    lp_window = max(1, int(SAMPLE_RATE / high_hz / 2))
    lp = []
    for i in range(n):
        start = max(0, i - lp_window)
        end = min(n, i + lp_window + 1)
        lp.append(sum(samples[start:end]) / (end - start))

    # High-pass: subtract a very wide moving average (removing below low_hz)
    hp_window = max(1, int(SAMPLE_RATE / low_hz / 2))
    result = []
    for i in range(n):
        start = max(0, i - hp_window)
        end = min(n, i + hp_window + 1)
        dc = sum(lp[start:end]) / (end - start)
        result.append(lp[i] - dc)

    return result


def generate_genuine_support() -> list:
    """Scenario A: Natural, clean human speech harmonics."""
    # Fundamental ~150Hz (female voice) with natural harmonic decay
    harmonics = [(1, 0.5), (2, 0.3), (3, 0.15), (4, 0.08), (5, 0.04)]
    base = generate_harmonics(150.0, harmonics)

    # Add speech-like modulation (syllable rhythm ~4Hz AM)
    modulated = []
    for i, s in enumerate(base):
        t = i / SAMPLE_RATE
        mod = 0.6 + 0.4 * math.sin(2 * math.pi * 4.2 * t)
        modulated.append(s * mod)

    samples = apply_amplitude_envelope(modulated, attack=0.15, decay=0.4)
    samples = add_noise(samples, snr_linear=0.008)  # Very clean
    return samples


def generate_ai_impersonation() -> list:
    """Scenario B: Flat spectral profile with vocoder artifacts and robotic pitch."""
    # Many equal-amplitude harmonics → high spectral flatness (vocoder signature)
    harmonics = [(1, 0.25), (2, 0.22), (3, 0.20), (4, 0.18), (5, 0.16),
                 (6, 0.14), (7, 0.12), (8, 0.10), (9, 0.09), (10, 0.08)]
    base = generate_harmonics(130.0, harmonics)

    # Robotic: unnaturally steady amplitude (no natural modulation)
    # Add slight phase distortion artifact
    distorted = []
    for i, s in enumerate(base):
        t = i / SAMPLE_RATE
        # High-frequency phase artifact at ~6kHz
        artifact = 0.06 * math.sin(2 * math.pi * 6200 * t + math.sin(2 * math.pi * 50 * t))
        distorted.append(s + artifact)

    samples = apply_amplitude_envelope(distorted, attack=0.05, decay=0.1)
    samples = add_noise(samples, snr_linear=0.005)
    return samples


def generate_hindi_phishing() -> list:
    """Scenario C: Moderate synthesis + phone codec narrowband."""
    harmonics = [(1, 0.35), (2, 0.28), (3, 0.20), (4, 0.15), (5, 0.12),
                 (6, 0.10), (7, 0.08)]
    base = generate_harmonics(140.0, harmonics)

    # Some natural-ish modulation but slightly too regular
    modulated = []
    for i, s in enumerate(base):
        t = i / SAMPLE_RATE
        mod = 0.7 + 0.3 * math.sin(2 * math.pi * 3.8 * t)
        modulated.append(s * mod)

    samples = apply_amplitude_envelope(modulated, attack=0.08, decay=0.2)
    # Apply telephony narrowband filter (300-3400Hz)
    samples = apply_bandpass_telephony(samples)
    samples = add_noise(samples, snr_linear=0.015)
    return samples


def generate_kannada_transfer() -> list:
    """Scenario D: Aggressive synthesis + comb-filtering injection artifacts."""
    harmonics = [(1, 0.30), (2, 0.25), (3, 0.22), (4, 0.18), (5, 0.15),
                 (6, 0.13), (7, 0.11), (8, 0.09)]
    base = generate_harmonics(125.0, harmonics)

    # Add comb-filtering pattern (simulating loudspeaker replay through room)
    combed = []
    delay_samples = int(SAMPLE_RATE * 0.002)  # 2ms delay = room reflection
    for i, s in enumerate(base):
        delayed = base[i - delay_samples] if i >= delay_samples else 0.0
        combed.append(s + 0.4 * delayed)

    samples = apply_amplitude_envelope(combed, attack=0.06, decay=0.15)
    samples = add_noise(samples, snr_linear=0.012)
    return samples


def main():
    print("=" * 60)
    print("VEYLORA — Generating Test Audio Samples")
    print("=" * 60)
    print(f"Output directory: {OUTPUT_DIR}")
    print(f"Sample rate: {SAMPLE_RATE} Hz | Duration: {DURATION_SEC}s each")
    print()

    generators = {
        "sample_genuine_support.wav": generate_genuine_support,
        "sample_ai_impersonation.wav": generate_ai_impersonation,
        "sample_hindi_phishing.wav": generate_hindi_phishing,
        "sample_kannada_transfer.wav": generate_kannada_transfer,
    }

    for filename, gen_func in generators.items():
        filepath = os.path.join(OUTPUT_DIR, filename)
        samples = gen_func()
        write_wav(filepath, samples)

    print()
    print(f"[OK] All {len(generators)} sample files generated successfully.")
    print("=" * 60)


if __name__ == "__main__":
    main()
