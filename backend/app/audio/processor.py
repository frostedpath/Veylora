import io
import time
import math
import wave
from typing import Dict, Any, Tuple, Optional
import numpy as np
from scipy import signal
from app.audio.stream_integrity import StreamIntegrityAnalyzer

class ChannelNoiseSimulator:
    """
    Telephony Codec & Noise Stress-Testing (PRD §35/§36).
    Simulates channel degradation to demonstrate multi-signal defense-in-depth
    when acoustic confidence drops.

    Modes:
      - CLEAN_WIDEBAND: Passthrough (16kHz full bandwidth)
      - GSM_NARROWBAND: 300Hz–3400Hz bandpass + 8kHz downsample/upsample
      - AMBIENT_NOISE: Additive office babble/street noise at ~10dB SNR
    """

    @staticmethod
    def apply(samples: np.ndarray, sr: int, mode: str = "CLEAN_WIDEBAND") -> tuple:
        """
        Applies the specified channel degradation to audio samples.
        Returns: (degraded_samples, degraded_flag, degraded_message)
        """
        mode = mode.upper().replace(" ", "_")

        if mode == "GSM_NARROWBAND" or mode == "GSM_8KHZ":
            return ChannelNoiseSimulator._gsm_narrowband(samples, sr)
        elif mode == "AMBIENT_NOISE" or mode == "AMBIENT_OFFICE":
            return ChannelNoiseSimulator._ambient_noise(samples, sr)
        else:
            return samples, False, None

    @staticmethod
    def _gsm_narrowband(samples: np.ndarray, sr: int) -> tuple:
        """
        GSM telephony simulation: bandpass 300–3400Hz, downsample to 8kHz, upsample back.
        Dramatically reduces acoustic feature fidelity.
        """
        nyquist = sr / 2.0
        low = 300.0 / nyquist
        high = min(3400.0 / nyquist, 0.99)

        if low >= high or low <= 0:
            return samples, True, "GSM filter: invalid frequency range for sample rate"

        try:
            b, a = signal.butter(4, [low, high], btype='band')
            filtered = signal.filtfilt(b, a, samples)
        except Exception:
            filtered = samples

        # Simulate 8kHz downsample → upsample roundtrip
        target_sr = 8000
        if sr > target_sr:
            downsample_factor = sr // target_sr
            if downsample_factor > 1:
                downsampled = filtered[::downsample_factor]
                # Upsample back via linear interpolation
                indices = np.linspace(0, len(downsampled) - 1, len(samples))
                filtered = np.interp(indices, np.arange(len(downsampled)), downsampled)

        return filtered.astype(np.float32), True, "GSM 8kHz narrowband codec active — acoustic confidence degraded"

    @staticmethod
    def _ambient_noise(samples: np.ndarray, sr: int) -> tuple:
        """
        Adds calibrated Gaussian noise at ~10dB SNR to simulate office/street ambiance.
        """
        rms_signal = np.sqrt(np.mean(samples ** 2) + 1e-12)
        # SNR 10dB → noise_rms = signal_rms / 10^(10/20) ≈ signal_rms / 3.16
        noise_rms = rms_signal / 3.16
        noise = np.random.normal(0, noise_rms, len(samples)).astype(np.float32)
        noisy = samples + noise
        return noisy, True, "Ambient office noise injected (SNR ~10dB) — acoustic confidence degraded"

    @staticmethod
    def available_modes() -> list:
        return [
            {"id": "CLEAN_WIDEBAND", "label": "Clean Wideband (16kHz)", "degraded": False},
            {"id": "GSM_NARROWBAND", "label": "GSM 8kHz Phone Codec", "degraded": True},
            {"id": "AMBIENT_NOISE", "label": "Ambient Office Noise", "degraded": True}
        ]


class AcousticFeatureProcessor:
    """
    Real-Time Acoustic Signal Processing & Feature Extractor.
    Extracts Voice Activity Detection (VAD), Spectral Flatness Measure (SFM),
    High-Frequency Rolloff/Bandwidth cutoffs, and Harmonic-to-Noise Ratio (HNR)
    to estimate synthetic voice probability and replay/injection anomalies.
    """

    DEFAULT_SR = 16000  # Target 16kHz standard for ASR and AASIST

    @staticmethod
    def bytes_to_audio_array(audio_bytes: bytes) -> Tuple[np.ndarray, int]:
        """
        Parses raw bytes into float32 numpy array normalized to [-1.0, 1.0].
        Supports WAV headers or assumes raw 16-bit signed PCM mono at 16kHz.
        """
        if len(audio_bytes) < 44:
            return np.zeros(0, dtype=np.float32), AcousticFeatureProcessor.DEFAULT_SR

        # Check for WAV header 'RIFF' and 'WAVE'
        if audio_bytes[:4] == b'RIFF' and audio_bytes[8:12] == b'WAVE':
            try:
                with wave.open(io.BytesIO(audio_bytes), 'rb') as wf:
                    sr = wf.getframerate()
                    n_channels = wf.getnchannels()
                    sampwidth = wf.getsampwidth()
                    frames = wf.readframes(wf.getnframes())

                    if sampwidth == 2:
                        data = np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0
                    elif sampwidth == 4:
                        data = np.frombuffer(frames, dtype=np.int32).astype(np.float32) / 2147483648.0
                    elif sampwidth == 1:
                        data = (np.frombuffer(frames, dtype=np.uint8).astype(np.float32) - 128.0) / 128.0
                    else:
                        data = np.frombuffer(frames, dtype=np.float32)

                    if n_channels > 1:
                        data = data.reshape(-1, n_channels).mean(axis=1)

                    return data, sr
            except Exception:
                pass

        # Fallback: Assume raw 16-bit PCM little-endian
        try:
            pcm16 = np.frombuffer(audio_bytes, dtype=np.int16).astype(np.float32) / 32768.0
            return pcm16, AcousticFeatureProcessor.DEFAULT_SR
        except Exception:
            # Fallback 2: float32
            try:
                f32 = np.frombuffer(audio_bytes, dtype=np.float32)
                return f32, AcousticFeatureProcessor.DEFAULT_SR
            except Exception:
                return np.zeros(0, dtype=np.float32), AcousticFeatureProcessor.DEFAULT_SR

    _default_integrity_analyzer: Optional[StreamIntegrityAnalyzer] = None

    @classmethod
    def _get_default_integrity_analyzer(cls) -> StreamIntegrityAnalyzer:
        if cls._default_integrity_analyzer is None:
            cls._default_integrity_analyzer = StreamIntegrityAnalyzer()
        return cls._default_integrity_analyzer

    @classmethod
    def analyze_audio(
        cls,
        audio_bytes: bytes,
        integrity_analyzer: Optional[StreamIntegrityAnalyzer] = None
    ) -> Dict[str, Any]:
        """
        Analyzes an audio segment and returns acoustic features, synthetic risk,
        injection/replay risk, and diagnostic telemetry.
        """
        t0 = time.perf_counter()
        samples, sr = cls.bytes_to_audio_array(audio_bytes)

        if len(samples) < 256:
            return {
                "is_speech": False,
                "vad_speech_ratio": 0.0,
                "synthetic_risk": 5.0,
                "synthetic_confidence": 0.50,
                "injection_risk": 5.0,
                "injection_confidence": 0.50,
                "spectral_flatness": 0.0,
                "rolloff_hz": 0.0,
                "hnr_db": 0.0,
                "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
                "reason": "Insufficient audio duration for acoustic classification"
            }

        # 1. Voice Activity Detection (VAD) via Frame Energy
        frame_len = int(sr * 0.03)  # 30ms frames
        if frame_len <= 0:
            frame_len = 512
        n_frames = len(samples) // frame_len

        speech_frames = 0
        energies = []
        for i in range(n_frames):
            frame = samples[i * frame_len : (i + 1) * frame_len]
            rms = np.sqrt(np.mean(frame ** 2) + 1e-12)
            energies.append(rms)
            if rms > 0.015:  # Energy threshold for speech
                speech_frames += 1

        vad_ratio = speech_frames / max(1, n_frames)
        is_speech = vad_ratio > 0.20

        # 2. Spectral Analysis (FFT)
        # Apply Hanning window
        window = np.hanning(len(samples))
        windowed = samples * window
        fft_vals = np.abs(np.fft.rfft(windowed))
        freqs = np.fft.rfftfreq(len(samples), d=1.0 / sr)
        psd = fft_vals ** 2 + 1e-12

        # 3. Spectral Flatness Measure (SFM)
        # SFM = exp(mean(log(psd))) / mean(psd)
        log_psd = np.log(psd)
        geo_mean = np.exp(np.mean(log_psd))
        arith_mean = np.mean(psd)
        spectral_flatness = float(geo_mean / arith_mean)

        # 4. Spectral Rolloff (85% energy threshold)
        cumulative_energy = np.cumsum(psd)
        total_energy = cumulative_energy[-1]
        rolloff_idx = np.where(cumulative_energy >= 0.85 * total_energy)[0]
        rolloff_hz = float(freqs[rolloff_idx[0]]) if len(rolloff_idx) > 0 else float(sr / 2)

        # 5. Harmonicity / HNR estimation via autocorrelation
        autocorr = signal.correlate(samples, samples, mode='full')
        autocorr = autocorr[len(autocorr)//2 :]
        # Look for pitch period between 50Hz and 500Hz
        min_lag = int(sr / 500)
        max_lag = int(sr / 50)
        if len(autocorr) > max_lag:
            search_region = autocorr[min_lag:max_lag]
            peak_val = np.max(search_region)
            zero_lag = autocorr[0] + 1e-12
            harmonic_ratio = max(0.01, min(0.99, peak_val / zero_lag))
            hnr_db = float(10 * np.log10(harmonic_ratio / (1.0 - harmonic_ratio)))
        else:
            hnr_db = 12.0

        # 6. Compute Calibrated Risks
        # Synthetic speech: Vocoder / diffusion models often feature abnormal spectral flatness,
        # unnaturally consistent pitch periodicity, or high-frequency phase artifacts.
        synthetic_risk = 10.0
        synthetic_confidence = 0.88
        synthetic_reasons = []

        if not is_speech:
            synthetic_risk = 5.0
            synthetic_confidence = 0.50
            synthetic_reasons.append("Ambient background / silence")
        else:
            # Voiced speech has clear pitch harmonics (HNR >= 7.0 dB)
            # Unvoiced sounds (fricatives / plosives / consonants / breath) naturally have low HNR and high SFM.
            is_voiced = hnr_db >= 7.0

            if is_voiced:
                # SFM for natural human speech in voiced segments over PC mics is typically 0.02 - 0.26
                # Synthetic neural vocoders or diffusion TTS exhibit abnormal spectral flatness during voiced phonemes
                if spectral_flatness > 0.32:
                    synthetic_risk += 40.0
                    synthetic_reasons.append("Vocoder phase distortion detected (SFM > 0.32 in voiced speech)")
                elif spectral_flatness > 0.26 and hnr_db > 22.0:
                    synthetic_risk += 20.0
                    synthetic_reasons.append("Elevated harmonic dispersion in voiced speech")

                # Synthetic TTS often exhibits robotic/unnaturally high pitch stability (high HNR)
                if hnr_db > 26.0 and spectral_flatness > 0.15:
                    synthetic_risk += 20.0
                    synthetic_reasons.append("Unnatural pitch over-regularity")
            else:
                # Natural unvoiced speech or room air
                synthetic_risk = 8.0
                synthetic_reasons.append("Natural unvoiced phonetic continuum")

            # High frequency rolloff anomaly (only for voiced speech where wideband synthesis shows high residual)
            if is_voiced and rolloff_hz > 7200 and spectral_flatness > 0.28:
                synthetic_risk += 20.0
                synthetic_reasons.append("Wideband synthesis high-freq residual")

        # 7. PRD §11 Layer 2: Replay & Audio Injection Risk with Stream Integrity Checks
        if integrity_analyzer is None:
            integrity_analyzer = cls._get_default_integrity_analyzer()

        layer2_res = integrity_analyzer.analyze_chunk(
            samples=samples,
            sr=sr,
            rolloff_hz=rolloff_hz,
            spectral_flatness=spectral_flatness
        )

        synthetic_risk = float(np.clip(synthetic_risk, 0.0, 100.0))
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)

        return {
            "is_speech": bool(is_speech),
            "vad_speech_ratio": round(float(vad_ratio), 3),
            "synthetic_risk": round(synthetic_risk, 1),
            "synthetic_confidence": round(float(synthetic_confidence), 2),
            "synthetic_reason": "; ".join(synthetic_reasons) if synthetic_reasons else "Natural human harmonic structure",
            "injection_risk": layer2_res["injection_risk"],
            "injection_confidence": layer2_res["confidence"],
            "injection_reason": "; ".join(layer2_res["reasons"]),
            "replay_risk": layer2_res["replay_risk"],
            "stream_integrity_risk": layer2_res["stream_integrity_risk"],
            "integrity_checks": layer2_res["integrity_checks"],
            "explicit_limitation": layer2_res["explicit_limitation"],
            "spectral_flatness": round(float(spectral_flatness), 4),
            "rolloff_hz": round(float(rolloff_hz), 1),
            "hnr_db": round(float(hnr_db), 1),
            "latency_ms": latency_ms,
            "degraded": False,
            "degraded_message": None,
            "channel_mode": "CLEAN_WIDEBAND"
        }

    @classmethod
    def analyze_audio_with_channel(
        cls,
        audio_bytes: bytes,
        channel_mode: str = "CLEAN_WIDEBAND",
        integrity_analyzer: Optional[StreamIntegrityAnalyzer] = None
    ) -> Dict[str, Any]:
        """
        PRD §35/§36 — Telephony Codec & Noise Stress-Testing.
        Applies channel degradation (GSM narrowband / ambient noise) BEFORE
        acoustic feature extraction so that confidence scores authentically
        reflect degraded acoustic conditions, demonstrating multi-signal
        defense-in-depth: even when acoustic confidence drops, Intent &
        Context signals prevent fraud bypass.
        """
        samples, sr = cls.bytes_to_audio_array(audio_bytes)

        degraded_samples, degraded, degraded_msg = ChannelNoiseSimulator.apply(
            samples, sr, mode=channel_mode
        )

        if degraded and len(degraded_samples) > 0:
            # Re-encode degraded samples back to raw bytes for reuse of analyze_audio
            degraded_bytes = (degraded_samples * 32767).astype(np.int16).tobytes()
        else:
            degraded_bytes = audio_bytes

        result = cls.analyze_audio(degraded_bytes, integrity_analyzer=integrity_analyzer)

        # When channel is degraded, confidence drops (PRD §36 behavior)
        if degraded:
            result["synthetic_confidence"] = round(
                result["synthetic_confidence"] * 0.72, 2
            )
            result["injection_confidence"] = round(
                result["injection_confidence"] * 0.72, 2
            )
            # Append degradation marker to reasons so UI can surface it
            if result.get("synthetic_reason"):
                result["synthetic_reason"] = (
                    f"{result['synthetic_reason']}; {degraded_msg}"
                )

        result["degraded"] = degraded
        result["degraded_message"] = degraded_msg
        result["channel_mode"] = channel_mode.upper().replace(" ", "_")
        return result


