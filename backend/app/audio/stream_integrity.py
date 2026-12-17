import numpy as np
from scipy import signal
from typing import Dict, Any, List, Optional
from collections import deque
import logging

logger = logging.getLogger("veylora.audio.integrity")

class StreamIntegrityAnalyzer:
    """
    PRD §11 — Layer 2: Replay & Audio Injection Detection
    
    Implements:
    - 11.1 Replay Detection (Acoustic transfer function, comb-filtering from loudspeaker playback)
    - 11.2 Deterministic Stream-Integrity Checks:
      1. Repeated Audio (spectral pattern repetition across recent chunks)
      2. Duplicate Windows (consecutive window cross-correlation > 0.96)
      3. Loop Artifacts (periodic repetition consistent with replay loops)
      4. Digital Discontinuities (step-function amplitude jumps violating vocal tract physical limits)
      5. Channel / Codec Anomalies (brickwall cutoffs, unexpected telephony compression)
    - 11.3 Combined Injection Risk: InjectionRisk = max(ReplayRisk, StreamIntegrityRisk)
    - 11.4 Explicit Limitation: Explicitly rejects "breathing = human" or "pauses = human".
    """

    def __init__(self, max_history_windows: int = 12):
        self.max_history_windows = max_history_windows
        # Ring buffer of recent audio windows (numpy arrays)
        self.window_history: deque = deque(maxlen=max_history_windows)
        # Ring buffer of window energy / spectral fingerprints
        self.energy_history: deque = deque(maxlen=max_history_windows)
        self.fingerprint_history: deque = deque(maxlen=max_history_windows)
        self.last_sample_val: Optional[float] = None

    def reset(self):
        """Reset state for a new audio session."""
        self.window_history.clear()
        self.energy_history.clear()
        self.fingerprint_history.clear()
        self.last_sample_val = None

    def analyze_chunk(
        self,
        samples: np.ndarray,
        sr: int = 16000,
        rolloff_hz: Optional[float] = None,
        spectral_flatness: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Runs the 5 deterministic stream-integrity checks and acoustic replay evaluation.
        
        Returns:
            Dict containing:
                replay_risk: float (0–100)
                stream_integrity_risk: float (0–100)
                injection_risk: float (0–100) = max(replay_risk, stream_integrity_risk)
                confidence: float (0.0–1.0)
                integrity_checks: Dict[str, bool]
                reasons: List[str]
                explicit_limitation: str (PRD §11.4)
        """
        if len(samples) == 0:
            return self._empty_result()

        # Normalize samples
        max_abs = np.max(np.abs(samples)) + 1e-9
        norm_samples = samples / max_abs if max_abs > 0.01 else samples
        rms_energy = float(np.sqrt(np.mean(samples**2)))
        # Realistic room noise floor threshold: quiet room / fan noise has RMS ~0.008 to 0.020
        is_silence = rms_energy < 0.020

        integrity_flags = {
            "duplicate_windows": False,
            "repeated_audio": False,
            "loop_artifacts": False,
            "digital_discontinuity": False,
            "codec_anomaly": False,
            "comb_filtering": False
        }
        reasons: List[str] = []
        integrity_penalty = 0.0
        replay_penalty = 8.0 # Clean baseline

        # If silence / ambient room noise, return low risk
        if is_silence:
            return {
                "replay_risk": 5.0,
                "stream_integrity_risk": 5.0,
                "injection_risk": 5.0,
                "confidence": 0.50,
                "integrity_checks": integrity_flags,
                "reasons": ["Ambient silence / low-energy window"],
                "explicit_limitation": "Stream integrity only (PRD §11.4; breathing/pauses not treated as human)"
            }

        # ─── 1. Duplicate Windows Check ──────────────────────────────────────
        # Only evaluate on active vocal speech (rms >= 0.035, not ambient fan/air)
        if len(self.window_history) > 0 and rms_energy >= 0.035:
            prev_window = self.window_history[-1]
            min_len = min(len(norm_samples), len(prev_window))
            if min_len > 128:
                curr_slice = norm_samples[:min_len]
                prev_slice = prev_window[:min_len]
                # Normalized Pearson correlation coefficient
                std_c = np.std(curr_slice)
                std_p = np.std(prev_slice)
                if std_c > 0.02 and std_p > 0.02:
                    corr = float(np.mean((curr_slice - np.mean(curr_slice)) * (prev_slice - np.mean(prev_slice))) / (std_c * std_p))
                    if corr > 0.985:
                        integrity_flags["duplicate_windows"] = True
                        integrity_penalty += 75.0
                        reasons.append(f"Duplicate audio windows detected (Pearson r={corr:.3f} > 0.985)")

        # ─── 2 & 3. Repeated Audio & Loop Artifacts ──────────────────────────
        # Generate 16-band energy fingerprint for current chunk (only for active speech)
        n_fft = min(512, len(samples))
        if n_fft >= 64 and rms_energy >= 0.035:
            freqs, psd = signal.welch(samples, fs=sr, nperseg=n_fft)
            psd_norm = psd / (np.sum(psd) + 1e-12)
            # 16 frequency bins
            bin_size = max(1, len(psd_norm) // 16)
            fingerprint = [float(np.mean(psd_norm[i * bin_size : (i + 1) * bin_size])) for i in range(16)]
            
            # Check historical similarity across ring buffer
            if len(self.fingerprint_history) >= 4:
                sims = []
                fp_arr = np.array(fingerprint)
                norm_fp = np.linalg.norm(fp_arr) + 1e-12
                for past_fp in self.fingerprint_history:
                    past_arr = np.array(past_fp)
                    past_norm = np.linalg.norm(past_arr) + 1e-12
                    cos_sim = float(np.dot(fp_arr, past_arr) / (norm_fp * past_norm))
                    sims.append(cos_sim)

                # Loop detection: periodic match with an earlier frame (lag >= 2)
                periodic_matches = [i for i, s in enumerate(sims[:-1]) if s > 0.97]
                if len(periodic_matches) >= 2:
                    integrity_flags["loop_artifacts"] = True
                    integrity_penalty += 60.0
                    reasons.append("Periodic audio loop artifact detected (circular buffer signature)")
                elif len(periodic_matches) == 1 and sims[periodic_matches[0]] > 0.995 and rms_energy >= 0.08:
                    integrity_flags["repeated_audio"] = True
                    integrity_penalty += 35.0
                    reasons.append("Repeated spectral audio segment detected")

            self.fingerprint_history.append(fingerprint)

        # ─── 4. Digital Discontinuities ──────────────────────────────────────
        # Inter-sample first-order differences
        # Physical human vocal cords cannot produce step-function instantaneous amplitude changes
        diffs = np.abs(np.diff(samples))
        max_diff = float(np.max(diffs)) if len(diffs) > 0 else 0.0
        
        # Check for step-function discontinuity inconsistent with vocal tract
        if max_diff > 0.80:
            integrity_flags["digital_discontinuity"] = True
            integrity_penalty += 40.0
            reasons.append("Step-function digital phase/amplitude discontinuity detected")

        # ─── 5. Channel / Codec Anomalies ────────────────────────────────────
        # Check brickwall cutoff (e.g. sharp energy drop-off)
        if rolloff_hz is not None:
            # G.711 / Narrowband telephony has sharp brickwall around 3.4kHz
            if 2900 <= rolloff_hz <= 3500:
                integrity_flags["codec_anomaly"] = True
                integrity_penalty += 20.0
                reasons.append(f"Narrowband telephony brickwall cutoff ({rolloff_hz:.0f}Hz)")
            elif rolloff_hz < 2200:
                integrity_flags["codec_anomaly"] = True
                integrity_penalty += 35.0
                reasons.append(f"Abnormal low-pass band-limiting ({rolloff_hz:.0f}Hz)")

        # ─── 6. Acoustic Replay (Comb-Filtering & Room Transfer) ─────────────
        # Loudspeaker playback recorded by mic exhibits periodic comb-filtering
        if len(samples) >= 512:
            freqs, psd = signal.welch(samples, fs=sr, nperseg=min(1024, len(samples)))
            half_psd = psd[: len(psd) // 2]
            # Comb filtering produces deep harmonic notches in structured signals
            # Broadband noise / mic hiss (SFM > 0.16) has random ripples and is not acoustic comb filtering
            geo_m = np.exp(np.mean(np.log(half_psd + 1e-12)))
            ari_m = np.mean(half_psd) + 1e-12
            local_sfm = geo_m / ari_m

            if local_sfm < 0.16 and rms_energy >= 0.035:
                peak_height = np.mean(half_psd) + 0.6 * np.std(half_psd)
                peaks, _ = signal.find_peaks(half_psd, distance=max(4, int(len(half_psd) * 0.03)), height=peak_height)
                if len(peaks) >= 8:
                    intervals = np.diff(peaks)
                    std_intervals = float(np.std(intervals))
                    # Acoustic reflection produces evenly spaced harmonic comb notches
                    if std_intervals < 3.0:
                        integrity_flags["comb_filtering"] = True
                        replay_penalty += 55.0
                        reasons.append(f"Acoustic comb-filtering detected (periodic reflection std={std_intervals:.2f})")
                    elif std_intervals < 4.5:
                        replay_penalty += 25.0
                        reasons.append("Mild acoustic reverberation notch signature")

        # ─── 7. Combined Layer 2 Risk (PRD §11.3) ────────────────────────────
        stream_integrity_risk = float(np.clip(integrity_penalty + 5.0, 0.0, 100.0))
        replay_risk = float(np.clip(replay_penalty, 0.0, 100.0))
        
        # PRD §11.3: InjectionRisk = max(ReplayRisk, StreamIntegrityRisk)
        injection_risk = float(max(replay_risk, stream_integrity_risk))

        # Confidence calculation
        confidence = 0.91
        if integrity_flags["codec_anomaly"]:
            confidence = 0.78 # Codec downsampling slightly reduces acoustic certainty per PRD §36

        # Update history
        self.window_history.append(norm_samples)
        self.energy_history.append(rms_energy)
        if len(samples) > 0:
            self.last_sample_val = float(samples[-1])

        return {
            "replay_risk": round(replay_risk, 1),
            "stream_integrity_risk": round(stream_integrity_risk, 1),
            "injection_risk": round(injection_risk, 1),
            "confidence": round(confidence, 2),
            "integrity_checks": integrity_flags,
            "reasons": reasons if reasons else ["Clean continuous audio stream; no replay or injection artifacts"],
            "explicit_limitation": "Stream integrity only (PRD §11.4; breathing/pauses not treated as human)"
        }

    def _empty_result(self) -> Dict[str, Any]:
        return {
            "replay_risk": 5.0,
            "stream_integrity_risk": 5.0,
            "injection_risk": 5.0,
            "confidence": 0.50,
            "integrity_checks": {
                "duplicate_windows": False,
                "repeated_audio": False,
                "loop_artifacts": False,
                "digital_discontinuity": False,
                "codec_anomaly": False,
                "comb_filtering": False
            },
            "reasons": ["Empty audio buffer"],
            "explicit_limitation": "Stream integrity only (PRD §11.4; breathing/pauses not treated as human)"
        }
