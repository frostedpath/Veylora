# Pre-Final Product Requirements Document

# Real-Time Voice Fraud Firewall — Context-Aware Impersonation & Transaction-Risk Prevention

**SIH Problem Statement ID:** 26104  
**Organization:** All India Council for Technical Education (Cyber Security Cell)  
**Category:** Software  
**Theme:** Blockchain & Cybersecurity  

---

## 1. Executive Summary

The **Real-Time Voice Fraud Firewall** is a security decision-support system designed to detect and prevent voice-based social-engineering attacks during live or near-live conversations.

The system does **not** treat voice deepfake detection as the complete solution. Instead, it combines four complementary signals:

1. **Synthetic Voice Detection**
2. **Replay / Audio Injection Detection**
3. **Conversation Intent & Social-Engineering Detection**
4. **Transaction / Caller Context**

These signals are continuously evaluated and fused into a calibrated **0–100 impersonation-risk score**.

The resulting risk score is passed through a **Policy Engine**, which recommends:

**ALLOW → WARN → VERIFY → BLOCK_RECOMMENDED**

A mandatory **Human / Downstream Authorization Gate** prevents the detection system itself from directly authorizing or rejecting a financial transaction.

The core idea is:

> **A suspicious voice becomes significantly more dangerous when that voice is simultaneously asking for an OTP, impersonating an authority figure, creating urgency, and requesting a high-value transaction.**

This contextual fusion is the primary differentiator of the proposed system.

---

# 2. Problem Statement

Generative AI has made high-quality voice cloning accessible enough to enable real-time impersonation of:

- Bank officials
- Company executives
- IT administrators
- Government officials
- Family members
- Customers
- Financial advisors
- Other trusted individuals

Traditional defenses such as caller ID, familiarity with a person's voice, and conventional voice authentication are insufficient against sophisticated voice impersonation.

A cloned voice can potentially reproduce the acoustic characteristics of a legitimate person, meaning that **voice similarity alone cannot establish that the caller is trustworthy**.

The security problem therefore has two dimensions:

### Identity Risk

> "Does this audio exhibit characteristics associated with synthetic, replayed, or injected speech?"

### Intent & Transaction Risk

> "What is the caller asking the victim to do, and how dangerous would that action be if the caller were malicious?"

The proposed system combines both.

---

# 3. Core Product Positioning

## Not Just a Deepfake Detector

The proposed system is a:

> **Real-Time Voice Fraud Firewall**

rather than a conventional voice-authentication or deepfake-detection system.

Existing voice-security approaches primarily answer:

> "Is this voice genuine?"

The proposed system attempts to answer:

> **"How likely is this ongoing conversation to be a voice-based impersonation attack, considering the voice, attack artifacts, conversation intent, and transaction context?"**

The system therefore combines:

**Voice Authenticity + Replay/Injection Risk + Social Engineering Intent + Context**

into a single actionable security signal.

---

# 4. Goals

The MVP shall:

- Continuously analyze live or simulated call audio.
- Detect synthetic/cloned speech.
- Detect replay and audio-injection artifacts.
- Transcribe relevant speech in near real time.
- Detect high-risk conversational intent.
- Support English, Hindi, Kannada, and code-switched speech.
- Incorporate transaction and caller context.
- Generate a calibrated 0–100 risk score.
- Smooth risk over time to reduce unstable alerts.
- Explain the reasons behind a risk decision.
- Recommend an appropriate security action.
- Pause a simulated sensitive transaction when risk is critical.
- Require independent verification before a blocked/recommended action can proceed.
- Maintain an auditable, tamper-evident event trail using a hash-chained ledger with a permissioned-blockchain adapter.

---

# 5. Non-Goals

The MVP will **not** claim to provide:

- Telecom-grade SS7/carrier integration.
- Production banking-core integration.
- Universal voice-deepfake detection.
- Human-level liveness detection.
- Reliable detection of every possible replay or injection attack.
- 80+ language support.
- Full emotional or psychological profiling.
- Autonomous financial authorization.
- Autonomous permanent transaction rejection.
- Regulatory certification.
- Guaranteed fraud detection.
- Perfect detection under every acoustic condition.

The system is a **decision-support security layer**, not a replacement for banking authorization systems or human security analysts.

---

# 6. Target Users

| User | Primary Need |
|---|---|
| Bank / Fintech Contact Center | Determine whether a transaction-related call presents elevated impersonation risk |
| Enterprise Finance Teams | Detect spoofed CFO/executive/vendor calls before financial action |
| IT / Security Teams | Identify voice-based social-engineering attempts |
| Individual Consumers | Receive warnings during suspicious calls |
| SOC / Fraud Analysts | Investigate flagged calls and understand why they were flagged |
| Hackathon Evaluators | Demonstrate an end-to-end voice-fraud prevention workflow |

---

# 7. MVP Scope

## 7.1 In Scope

### Audio

- Microphone/WebRTC audio ingestion.
- Simulated call-stream ingestion.
- Voice Activity Detection.
- Audio normalization.
- 2–4 second overlapping windows.
- Near-real-time inference.

### Layer 1

- Synthetic voice detection using **AASIST**.

### Layer 2

- Replay detection.
- Audio-loop detection.
- Stream-integrity checks.
- Injection/channel anomaly detection.

### Layer 3

- Streaming ASR.
- English/Hindi/Kannada transcription.
- Code-switching support.
- Intent classification.
- Social-engineering detection.

### Layer 4

- Caller trust/context.
- Transaction value.
- Call origin.
- Historical/session context.

### Risk Engine

- Calibrated risk fusion.
- Temporal smoothing.
- Risk confidence.
- Signal availability.
- Degraded-mode operation.

### Policy Engine

- ALLOW
- WARN
- VERIFY
- BLOCK_RECOMMENDED

### Application

- SOC-style dashboard.
- Risk timeline.
- Signal explanations.
- Simulated transaction.
- Transaction pause.
- Independent verification flow.
- Audit trail.

---

# 7A. Zero-Cost SIH MVP Architecture

The SIH MVP is designed to be buildable and demonstrable at **₹0 mandatory software/infrastructure cost**.

### 7A.1 Cost Principles

- No mandatory paid APIs.
- No mandatory paid cloud GPU.
- No paid database or managed backend.
- No paid blockchain/RPC service.
- No commercial subscription required for the core demo.
- Prefer local/open-source inference and local storage.
- Internet may be required for initial model/dataset setup, but the completed demo should run locally without a live paid service.

### 7A.2 Compute Strategy

Because hackathon hardware may be limited, the build follows:

**Pretrained/open model → local inference → validation → optional fine-tuning**

Training large anti-spoofing models from scratch is not a requirement for the MVP. Lightweight inference, CPU-compatible fallbacks, and synchronized demo inference are acceptable when clearly labelled.

### 7A.3 Local-First Services

Recommended zero-cost components:

- Local Python inference services
- faster-whisper for ASR
- AASIST checkpoints for spoof/synthetic detection
- MuRIL-base-cased for multilingual intent classification
- SQLite for local session/audit storage
- WebSocket or HTTP chunk streaming
- Local browser-based SOC dashboard

### 7A.4 Zero-Cost Blockchain Strategy

The MVP uses the local SHA-256 hash-chained ledger defined in §32. This provides a deterministic, tamper-evident audit demonstration without paid blockchain infrastructure.

A local Hyperledger Fabric deployment may be used as an optional enhancement if the team has sufficient time and hardware. Production architecture keeps the ledger behind an adapter so a permissioned enterprise blockchain can replace the local ledger later.

### 7A.5 Offline Demo Mode

The complete hackathon demo must have an offline-capable path using:

- Pre-downloaded model weights
- Local test audio
- Local transcripts/fallbacks where necessary
- Local SQLite data
- Local audit-chain verification
- No paid external API dependency

### 7A.6 Zero-Cost Acceptance Criteria

The MVP is considered zero-cost when:

1. No paid API is required.
2. No paid cloud GPU is required.
3. No paid database is required.
4. No paid blockchain/RPC endpoint is required.
5. No commercial subscription is required for the core demo.
6. The full demonstration runs on the team's existing hardware.
7. After initial setup/downloads, the demo can run without Internet access.

---

# 8. High-Level Architecture

```text
                         LIVE CALL
                             |
                             v
                    AUDIO STREAM INGESTION
                             |
                             v
                PREPROCESSING / VAD / NORMALIZE
                             |
              +--------------+--------------+
              |              |              |
              v              v              v
        LAYER 1          LAYER 2        AUDIO SIGNALS
     SYNTHETIC VOICE   REPLAY /         CHANNEL /
        DETECTOR       INJECTION        INTEGRITY
              |              |
              +--------------+
                     |
                     v
              CONVERSATION AI
                     |
             +-------+-------+
             |               |
             v               v
            ASR          INTENT ENGINE
             |               |
             +-------+-------+
                     |
                     v
               CONTEXT ENGINE
                     |
                     v
             RISK FUSION ENGINE
                     |
              0–100 CALIBRATED
                     |
                     v
              TEMPORAL SMOOTHING
                     |
                     v
                POLICY ENGINE
                     |
        +------------+------------+
        |            |            |
       ALLOW        WARN       VERIFY
                                  |
                                  v
                         BLOCK_RECOMMENDED
                                  |
                                  v
                   HUMAN / DOWNSTREAM
                    AUTHORIZATION GATE
                                  |
                    +-------------+
                    |
                    v
             SIMULATED TRANSACTION
                    |
                    v
              AUDIT TRAIL / SOC
```

---

# 9. Audio Processing Pipeline

## 9.1 Audio Ingestion

The system accepts:

- Microphone input
- WebRTC stream
- Recorded call
- Simulated live stream

For the hackathon MVP, a simulated call stream may be used when direct telephony integration is unavailable.

The UI must clearly label simulated input as:

> **SIMULATED CALL STREAM**

rather than implying telecom integration.

---

## 9.2 Voice Activity Detection

VAD separates speech from:

- Silence
- Background noise
- Non-speech intervals

Only relevant speech regions are forwarded to downstream models.

---

## 9.3 Audio Normalization

The preprocessing stage performs:

- Resampling
- Amplitude normalization
- Channel normalization
- Optional noise conditioning
- Window segmentation

The system uses:

> **2–4 second overlapping windows**

for synthetic-voice analysis.

A 50% overlap can be used during MVP evaluation.

---

# 10. Layer 1 — Synthetic Voice Detection

## 10.1 Model Selection

The MVP will use:

> **AASIST — Audio Anti-Spoofing using Integrated Spectro-Temporal Graph Attention Networks**

as the primary synthetic/spoofed speech detector.

**RawNet2 is not an MVP alternative.**

This removes ambiguity from the implementation plan and ensures that the team can optimize around one architecture.

---

## 10.2 Model Objective

The detector estimates whether the analyzed audio window contains characteristics associated with spoofed/synthetic speech.

Output:

```json
{
  "synthetic_probability": 0.0
}
```

---

<div align="center" style="background-color: #fee2e2; border: 2px solid #ef4444; border-radius: 8px; padding: 12px; margin: 20px 0;">
  <span style="color: #dc2626; font-weight: 900; font-size: 16px; letter-spacing: 1px;">
    🔴 COMPLETED UP TO HERE (PHASE 1 - PHASE 4 COMPLETE) 🔴
  </span>
  <br/>
  <span style="color: #b91c1c; font-size: 12px; font-weight: 600;">
    [ Audio Ingestion • AASIST Anti-Spoofing Architecture • Real-Time Feature Extraction Pipeline • WebSocket Stream ]
  </span>
</div>

---

to:

```text
1.0
```

where a higher value indicates stronger evidence of synthetic/spoofed audio.

The raw probability is converted into:

```text
VoiceSyntheticRisk = 0–100
```

after calibration.

---

## 10.3 Training / Evaluation

The MVP will use publicly available anti-spoofing datasets such as:

- ASVspoof datasets
- Other legally usable synthetic-speech datasets

The system will distinguish between:

- Training speakers
- Validation speakers
- Unseen test speakers
- Unseen synthesis systems where possible

No accuracy number will be claimed before evaluation.

---

## 10.4 Indian-Context Testing

A major evaluation requirement is testing under:

- Indian-accented English
- Hindi
- Kannada
- Code-switching
- 8 kHz/telephone-quality audio
- Compression
- Background noise
- Bluetooth microphones

If suitable Indian-language synthetic-speech datasets are unavailable, this will be explicitly identified as a dataset limitation.

---

# 11. Layer 2 — Replay & Audio Injection Detection

The system will not make a generic claim of "human liveness."

Instead, Layer 2 specifically addresses:

> **Replay and audio-stream integrity.**

---

## 11.1 Replay Detection

**Locked MVP implementation:** a dedicated replay/spoof classifier using the **AASIST architecture with replay-specific fine-tuned weights**, evaluated using replay-attack data such as the **ASVspoof Physical Access** task. This is a separate model checkpoint from the Layer 1 synthetic-speech detector.

The detector will estimate:

```text
ReplayRisk = 0–100
```

---

## 11.2 Deterministic Stream-Integrity Checks

In addition to the classifier, the system will implement lightweight signal-integrity checks.

Potential checks include:

### Repeated Audio

Detect unusually repeated:

- Waveform segments
- Spectral patterns
- Mel-spectrogram regions

### Duplicate Windows

Check whether consecutive audio windows contain unusually similar content.

### Loop Artifacts

Identify possible periodic repetition consistent with replay loops.

### Digital Discontinuities

Identify abrupt discontinuities inconsistent with natural continuous speech.

### Channel / Codec Anomalies

Check for unexpected:

- Sampling-rate changes
- Codec characteristics
- Channel changes
- Compression artifacts

---

## 11.3 Injection Risk

The layer produces:

```text
ReplayRisk
StreamIntegrityRisk
```

and combines them:

```text
InjectionRisk = max(
    ReplayRisk,
    StreamIntegrityRisk
)
```

The result is normalized to:

```text
0–100
```

---

## 11.4 Explicit Limitation

The system does **not** claim:

> "Breathing detected = human."

or:

> "Natural pauses = human."

A sophisticated synthetic voice may reproduce breathing, pauses, prosody, and other human-like characteristics.

Therefore Layer 2 is specifically positioned as:

> **Replay / Injection / Stream Integrity Analysis**

rather than a complete liveness detector.

---

# 12. Layer 3 — Conversation AI

**Locked MVP NLP stack:** `faster-whisper` for streaming ASR + **MuRIL-base-cased** fine-tuned for the intent taxonomy below. MuRIL is selected as the primary multilingual Indian-language classifier; deterministic multilingual rules provide a safety fallback when semantic inference is unavailable.

This is one of the most important layers because a voice can appear genuine while the conversation itself reveals a social-engineering attack.

---

# 12.1 Streaming ASR

The MVP will use:

> **faster-whisper**

for speech recognition.

The ASR layer will support:

- English
- Hindi
- Kannada
- English-Hindi code-switching
- English-Kannada code-switching

Example:

> "Sir OTP bata do, account verify karna hai."

should be treated as a single conversational event rather than requiring language-specific manual segmentation.

---

# 12.2 ASR Output

Each partial transcript should include:

```json
{
  "text": "Sir OTP bata do, account verify karna hai",
  "language": "hi-en",
  "confidence": 0.87
}
```

---

# 12.3 Intent Categories

The intent engine classifies conversation into:

```text
FINANCIAL_TRANSFER
OTP_CREDENTIAL_REQUEST
PASSWORD_RESET
SENSITIVE_INFORMATION_REQUEST
AUTHORITY_IMPERSONATION
URGENCY_PRESSURE
ACCOUNT_TAKEOVER
BENIGN_CONVERSATION
UNKNOWN
```

Multiple intents may be active simultaneously.

Example:

```text
FINANCIAL_TRANSFER
+
OTP_CREDENTIAL_REQUEST
+
AUTHORITY_IMPERSONATION
+
URGENCY_PRESSURE
```

is significantly more concerning than any individual signal.

---

# 12.4 Intent Detection Strategy

The MVP uses a hybrid approach:

### 1. Deterministic Rules

Keyword/entity patterns for high-confidence concepts such as:

- OTP
- PIN
- password
- transfer
- account verification
- bank
- manager
- CFO
- urgent
- immediately
- confidential

### 2. Multilingual Semantic Classification

A multilingual classifier identifies semantically equivalent requests even when exact keywords are absent.

### 3. Conversation-State Accumulation

Risk should accumulate across multiple utterances.

Example:

```text
"Hi, this is Rahul."
        ↓
Low intent risk

"I'm calling from your bank."
        ↓
Authority risk increases

"Your account has a problem."
        ↓
Social engineering risk increases

"Tell me the OTP."
        ↓
Credential risk increases

"Do it now, otherwise your account will be blocked."
        ↓
Urgency risk increases
```

The system should therefore analyze the **conversation**, not just isolated sentences.

---

# 12.5 ASR Confidence Handling

ASR uncertainty must not be interpreted as a safe conversation.

If:

```text
IntentConfidence < 0.60
```

then:

```text
Intent = UNKNOWN
```

and the system must **not** assign:

```text
IntentRisk = 0
```

simply because the model was uncertain.

Instead:

```text
IntentRisk = UNKNOWN
IntentConfidence = LOW
```

This distinction is critical:

> **Unknown ≠ Safe**

---

# 13. Layer 4 — Context Engine

The same voice signal can represent very different levels of danger depending on context.

Example:

### Scenario A

A slightly suspicious voice asks:

> "What time does the office close?"

Potential risk:

> Low

### Scenario B

The same suspicious voice says:

> "Transfer ₹25 lakh immediately and send me the OTP."

Potential risk:

> Critical

Therefore contextual information is a first-class signal.

---

# 13.1 Context Inputs

The context engine can consume:

### Caller Identity

```text
Known Contact
Unknown Contact
Unverified Contact
```

### Transaction Value

Example:

```text
₹0
₹1,000
₹10,000
₹1,00,000
₹25,00,000
```

### Call Origin

Examples:

```text
Known Number
Unknown Number
Spoofed/Unverified Origin
External Channel
```

### Historical Context

Examples:

```text
No Previous Interaction
Normal Interaction History
Recent Failed Verification
Previous Fraud Alert
```

---

# 13.2 Real vs. Simulated Context

For the hackathon MVP, actual bank integrations are not required.

The system will use a:

> **Simulated Transaction / Context Adapter**

to demonstrate the architecture.

Example:

```json
{
  "caller_verified": false,
  "transaction_value": 2500000,
  "call_origin": "unknown",
  "previous_fraud_alert": false
}
```

The dashboard must explicitly label this as:

> **SIMULATED CONTEXT**

No simulated bank data will be presented as a real banking integration.

---

# 13.3 Context Risk

The MVP will initially use interpretable feature-level weighting:

```text
ContextRisk =
    0.40 × TransactionValueRisk
  + 0.25 × CallerTrustRisk
  + 0.20 × CallOriginRisk
  + 0.15 × HistoricalRisk
```

These are **initial engineering weights**, not scientifically validated ground truth.

During future iterations, these feature weights can be replaced by learned/calibrated models.

## 13.4 Context Weight Validation Plan

The fixed weights above are a launch default, not a permanent design choice. They will be validated and revised as follows:

1. **Scenario panel labeling.** A panel of 3–5 team members independently rank a fixed set of ~40 synthetic context scenarios (varying transaction value, caller trust, call origin, and history) from least to most concerning. Inter-rater agreement (Kendall's W) is measured before the ranking is used as ground truth.
2. **Weight fitting.** The panel's ordinal rankings are used to fit weights via ordinal/rank regression rather than asserting them by intuition. The 0.40/0.25/0.20/0.15 split is treated as a hypothesis to be checked, not a result.
3. **Sensitivity analysis.** Each weight is perturbed by ±0.10 to confirm that small changes do not flip the resulting risk band (SAFE/CAUTION/SUSPICIOUS/CRITICAL) for the demo scenarios — this bounds how much the arbitrary starting point matters for the MVP's conclusions.
4. **Documented status.** Until steps 1–3 are complete, the dashboard and any written materials will describe `ContextRisk` as **"engineering estimate, pending panel validation"** rather than presenting it as calibrated.

This does not fully resolve the lack of real-world labeled fraud data (see §37, Dataset Gap), but it replaces "weights we picked" with "weights we checked," which is the honest bar for a hackathon MVP.

---

# 14. Risk Fusion Engine

The original fixed fusion:

```text
0.45 Voice
0.15 Injection
0.25 Intent
0.15 Context
```

is intentionally removed.

Those weights would be arbitrary without experimental validation.

---

# 14.1 Fusion Model

The MVP uses a:

> **Calibrated supervised logistic-regression risk model**

Inputs:

```text
VoiceSyntheticRisk
InjectionRisk
IntentRisk
ContextRisk
ASRConfidence
LayerAvailability
```

The model outputs:

```text
FraudRisk ∈ [0,100]
```

The score is calibrated using validation data so that the numerical risk has a meaningful relationship to observed attack likelihood.

## 14.1.1 Fusion Training & Validation Plan

Unlike Layers 1–3, there is no public dataset of labeled *fused* fraud sessions (voice + replay + intent + context, jointly). The fusion model's training data will therefore be constructed rather than sourced:

1. **Synthetic session construction.** Using the Evaluation Matrix (§22), each cell (speaker × language × channel × attack type × conversation type) is combined with a sampled context profile (transaction value, caller trust, origin, history) to produce a labeled session: `attack = 1` for TTS/voice-conversion/replay attacks paired with malicious-intent conversations, `attack = 0` for genuine-voice/benign-intent sessions. This produces per-layer scores (`VoiceSyntheticRisk`, `InjectionRisk`, `IntentRisk`, `ContextRisk`) as features and a binary/graded label as the target.
2. **Split discipline.** Sessions are split by speaker and by synthesis system (not just by session) into train/validation/test, so the fusion model is not evaluated on speakers or attack systems it trained on — the same discipline already specified for Layer 1 in §10.3 is extended to the fusion stage.
3. **Calibration.** Platt scaling or isotonic regression is applied on the validation split so that a fused score of, e.g., 80 corresponds to a consistent empirical attack rate across the test set, not just a monotonic ranking.
4. **Known limitation.** Because the "fused sessions" are constructed by combining independently-scored layers rather than recorded from real joint attacks, the fusion model captures *plausible* signal correlations, not *observed* ones. This is flagged in §38 (Limitations) rather than hidden, and is the top candidate for real-data collection in Phase 2.
5. **Fallback if fusion training does not converge in time.** If the logistic-regression fusion model cannot be trained and validated before the demo, the system falls back to the interpretable weighted-sum formula (voice/injection/intent/context) as a transparent placeholder, clearly labeled `FUSION: RULE-BASED FALLBACK` on the dashboard — never silently substituted.

---

# 14.2 Signal Availability

Every layer returns:

```text
Score
Confidence
Availability
Timestamp
```

Example:

```json
{
  "voice": {
    "risk": 82,
    "confidence": 0.94,
    "available": true
  },
  "intent": {
    "risk": 91,
    "confidence": 0.88,
    "available": true
  },
  "context": {
    "risk": 75,
    "confidence": 1.0,
    "available": true
  }
}
```

---

# 14.3 Missing Signals

An unavailable signal must **never automatically become zero risk**.

Bad approach:

```text
ASR unavailable → IntentRisk = 0
```

Correct approach:

```text
ASR unavailable
        ↓
Intent = UNKNOWN
        ↓
IntentConfidence = 0
        ↓
Risk confidence decreases
        ↓
Remaining signals continue operating
```

---

# 14.4 Degraded Mode

If one component fails:

```text
Continue processing with remaining available signals.
```

But the dashboard must show:

> **PROTECTION DEGRADED**

If multiple critical components fail:

> **RISK CONFIDENCE LOW — INDEPENDENT VERIFICATION REQUIRED**

If the entire inference pipeline fails:

> **PROTECTION UNAVAILABLE**

The system must **never display SAFE merely because detection failed.**

---

# 15. Temporal Risk Smoothing

Raw risk can fluctuate between consecutive windows.

The system therefore applies temporal smoothing:

```text
RiskSmoothed(t)
=
α × Risk(t)
+
(1 − α) × RiskSmoothed(t−1)
```

---

## 15.1 Alpha Selection

Instead of permanently assuming a value, the prototype will evaluate:

```text
α ∈ {0.3, 0.4, 0.5, 0.6, 0.7, 0.8}
```

The selected value will balance:

- Detection speed
- False alerts
- Risk stability
- Alert persistence

For initial prototype development:

```text
α = 0.6
```

may be used as a temporary engineering default.

It must be labelled:

> **Prototype default — pending validation**

---

# 16. Risk States

The final thresholds will be selected using validation data.

Threshold selection will consider:

- False-positive rate
- Recall
- Detection delay
- Missed high-value attack cost
- Number of unnecessary verification events

The following bands may be used as **initial UI placeholders only**:

| Score | State | Meaning |
|---:|---|---|
| 0–29 | SAFE | No strong evidence of attack |
| 30–59 | CAUTION | Some suspicious signals |
| 60–79 | SUSPICIOUS | Significant evidence requiring verification |
| 80–100 | CRITICAL | Strong combined evidence of impersonation/social engineering |

These values are **not claimed to be scientifically validated thresholds** until evaluation is completed.

---

# 17. Explainable Risk

The system should never display only:

```text
Risk = 93
```

Instead it should explain:

```text
CRITICAL RISK — 93/100

Reasons:

• Synthetic voice probability elevated
• Replay/injection anomaly detected
• Financial transfer request detected
• OTP request detected
• Caller claims authority role
• Urgency language detected
• Caller is not independently verified
• Transaction value: ₹25,00,000
```

This improves analyst and user trust.

---

# 18. Policy Engine

The Risk Fusion Engine does not directly perform financial actions.

Architecture:

```text
Risk Fusion
     ↓
Policy Engine
     ↓
Action Recommendation
     ↓
Human / Downstream Authorization Gate
     ↓
Simulated Transaction
```

---

# 18.1 Policy States

| Risk | Policy Recommendation |
|---|---|
| SAFE | ALLOW / CONTINUE MONITORING |
| CAUTION | WARN |
| SUSPICIOUS | VERIFY |
| CRITICAL | BLOCK_RECOMMENDED |

---

# 18.2 SAFE

System:

- Continues monitoring.
- Does not interrupt normal operation.
- Displays low-risk state.

---

# 18.3 WARN

System:

- Warns user/agent.
- Continues monitoring.
- Displays relevant risk factors.

---

# 18.4 VERIFY

System:

- Requests independent verification.
- Can initiate callback/MFA workflow.
- Flags session for review.

Example:

> "Verify the caller using an independently obtained contact method."

---

# 18.5 BLOCK_RECOMMENDED

For a critical session:

```text
CRITICAL RISK
      ↓
BLOCK_RECOMMENDED
      ↓
PAUSE SENSITIVE ACTION
      ↓
INDEPENDENT VERIFICATION
      ↓
HUMAN / DOWNSTREAM AUTHORIZATION
```

The system recommends blocking; it does not autonomously become the banking authority.

---

# 19. Mandatory Authorization Gate

The architecture explicitly prevents:

```text
Detector → Transaction
```

Instead:

```text
Detector
   ↓
Risk
   ↓
Policy
   ↓
Recommendation
   ↓
Authorization Gate
   ↓
Transaction
```

The simulated transaction system cannot proceed from a CRITICAL state without the verification/authorization step.

The audit log records:

```text
Risk score
Policy recommendation
Timestamp
Reasons
Verification status
Human/downstream decision
Final simulated action
```

---

# 20. End-to-End Latency Requirements

The previous generic requirement of:

> "<300 ms"

is insufficient because individual model inference time is not the same as real-world response time.

The MVP therefore tracks both component latency and end-to-end latency.

---

## 20.1 Target Component Budget

| Component | Target |
|---|---:|
| Audio window availability / stride | ~1000 ms |
| VAD + preprocessing | <30 ms |
| AASIST inference | <150 ms |
| Replay/injection analysis | <80 ms |
| ASR partial result | <500 ms |
| Intent inference | <50 ms |
| Risk fusion | <20 ms |
| Policy engine | <20 ms |
| Dashboard event delivery | <50 ms |

---

## 20.2 End-to-End Target

MVP target:

> **≤1.5 seconds from the start of a relevant high-risk utterance to an actionable risk update**

This is a more realistic and demonstrable real-time requirement.

Individual inference latency will still be reported separately.

---

# 21. Evaluation Strategy

The system will not report a single generic "accuracy" value.

Each layer will be evaluated independently.

---

# 21.1 Synthetic Voice Metrics

Measure:

- ROC-AUC
- EER
- Recall
- Precision
- False Positive Rate
- False Negative Rate

---

# 21.2 Replay / Injection Metrics

Measure:

- Replay detection recall
- Replay precision
- False positive rate
- Detection latency
- Performance under channel changes

---

# 21.3 Intent Metrics

Measure:

- Intent accuracy
- Macro F1
- Per-class precision/recall
- Unknown/low-confidence handling
- ASR error impact

Special attention will be given to:

- Hindi
- Kannada
- English
- Code-switching

---

# 21.4 End-to-End Metrics

Measure:

### Time-to-Warning

Time from:

```text
start of malicious utterance
```

to:

```text
risk alert
```

### Prevented Action Rate

Percentage of simulated high-risk transactions correctly interrupted before completion.

### False Alarm Rate

Percentage of genuine calls incorrectly escalated.

### Explanation Quality

Whether the displayed reasons correctly correspond to the signals that caused escalation.

---

# 22. Evaluation Matrix

| Dimension | Test Conditions |
|---|---|
| Speaker | Male, female, varied age groups |
| Language | English, Hindi, Kannada |
| Speech | Monolingual + code-switched |
| Audio | Clean microphone |
| Telephony | 8 kHz / compressed |
| Environment | Quiet + noisy |
| Microphone | Standard + Bluetooth |
| Attack | TTS |
| Attack | Voice conversion |
| Attack | Replay |
| Attack | Partial synthetic speech |
| Conversation | Benign |
| Conversation | Credential request |
| Conversation | Financial transfer |
| Conversation | Authority impersonation |
| Conversation | Urgency/social engineering |

Performance should be reported per condition rather than only as a blended headline number.

---

# 23. Initial Performance Targets

The following are **engineering targets**, not achieved results:

| Metric | Target |
|---|---:|
| ROC-AUC | ≥0.95 |
| EER | ≤8% |
| Synthetic speech recall | ≥90% |
| Synthetic speech precision | ≥90% |
| False positive rate | <5% |
| Detection window | ≤4 sec |
| End-to-end actionable update | ≤1.5 sec |

These targets must only be presented as achieved if the evaluation actually demonstrates them.

---

# 24. UI / SOC Dashboard

The application should look like a security operations interface rather than a generic analytics dashboard.

Example:

```text
┌──────────────────────────────────────────────────┐
│             LIVE CALL PROTECTION                 │
├──────────────────────────────────────────────────┤
│ Caller: +91 XXXXX XXXXX                          │
│ Status: LIVE                                      │
│ Context: SIMULATED                                │
│                                                  │
│ VOICE SYNTHETIC RISK     ███████████░  86       │
│ REPLAY / INJECTION       ████████░░░░  68       │
│ SOCIAL ENGINEERING       ████████████  91       │
│ CONTEXT RISK             ██████████░░  78       │
│                                                  │
│              ⚠ CRITICAL RISK: 93/100            │
│                                                  │
│ Reasons:                                         │
│ • Synthetic speech indicators detected          │
│ • Financial transfer request detected            │
│ • OTP request detected                           │
│ • Authority impersonation detected              │
│ • Urgency language detected                      │
│ • Caller not independently verified              │
│ • Transaction value: ₹25,00,000                  │
│                                                  │
│ Recommendation: BLOCK_RECOMMENDED               │
│                                                  │
│ [ VERIFY IDENTITY ]   [ PAUSE ACTION ]          │
└──────────────────────────────────────────────────┘
```

---

# 25. Dashboard Components

The MVP dashboard should include:

### Live Risk Score

```text
93 / 100
CRITICAL
```

### Signal Breakdown

```text
Synthetic Voice
Replay/Injection
Social Engineering
Context
```

### Risk Timeline

Example:

```text
10:01  SAFE
10:02  CAUTION
10:03  SUSPICIOUS
10:04  CRITICAL
```

### Detected Events

```text
10:03 OTP request
10:03 Authority claim
10:04 Financial transfer
10:04 Urgency
```

### Context

```text
Caller: Unverified
Transaction: ₹25,00,000
Origin: Unknown
```

### Action

```text
BLOCK_RECOMMENDED
```

### Verification

```text
[ VERIFY ]
[ SECURITY OVERRIDE ]
```

---

# 26. Demo Scenario

The primary hackathon demonstration will simulate two calls.

---

## Scenario A — Genuine Call

A legitimate caller has:

```text
Normal voice
No replay indicators
Normal conversation
No sensitive request
Known/verified context
```

Expected:

```text
LOW RISK
→ ALLOW
```

---

## Scenario B — AI Impersonation

A cloned voice impersonates a senior official.

Conversation:

> "This is the finance department. We have an urgent transaction that needs to be completed immediately."

Then:

> "Transfer ₹25 lakh to the account I sent."

Then:

> "Send me the OTP once you receive it."

System detects:

```text
Synthetic Voice
+
Authority Impersonation
+
Financial Transfer
+
OTP Request
+
Urgency
+
Unverified Caller
+
High Transaction Value
```

Risk increases:

```text
SAFE
 ↓
CAUTION
 ↓
SUSPICIOUS
 ↓
CRITICAL
```

Policy:

```text
BLOCK_RECOMMENDED
```

Transaction:

```text
PAUSED
```

The system then requires:

```text
Independent Verification
```

before the simulated transaction can proceed.

---

# 27. Build Priority

To prevent the project from failing because of the hardest component, implementation is divided into priorities.

---

## P0 — Must Work

These components form the minimum viable security demonstration:

- Live/simulated audio ingestion
- VAD
- AASIST inference
- Risk engine
- Policy engine
- SOC dashboard
- Simulated transaction
- Transaction pause
- Verification gate
- Audit trail

If these work, the team has a functioning end-to-end demonstration.

---

## P1 — Important

- Streaming ASR
- Intent detection
- Context simulator
- Replay classifier
- Stream-integrity checks

---

## P2 — Enhancement

- Better code-switching
- Advanced replay detection
- Noise robustness
- More Indian-language evaluation
- Advanced analytics
- More sophisticated injection detection

---

# 28. Failure & Fallback Strategy

The project must continue functioning even if a sophisticated component fails during the hackathon.

---

## AASIST Failure

Fallback:

> Precomputed benchmark inference or synchronized recorded inference stream.

The UI must indicate:

```text
VOICE MODEL: DEMO FALLBACK
```

---

## ASR Failure

Fallback:

> Pre-transcribed synchronized demo transcript.

The system must indicate:

```text
ASR: SIMULATED TRANSCRIPT
```

---

## Intent Model Failure

Fallback:

> Deterministic multilingual rules.

---

## Replay Model Failure

Fallback:

> Stream-integrity checks + benchmark classifier output where available.

---

## Context Integration Failure

Fallback:

> Fixed simulated scenario profiles.

---

## WebSocket Failure

Fallback:

> HTTP chunk-based streaming.

---

## Banking Integration Failure

Fallback:

> UI-based transaction state machine.

The project must never present a fallback/mock component as a real production integration.

---

# 29. Team Workstreams

## Workstream A — Audio / ML

Responsible for:

- Audio ingestion
- VAD
- Preprocessing
- AASIST
- Replay detection
- Audio integrity

---

## Workstream B — ASR / NLP

Responsible for:

- faster-whisper
- Multilingual transcription
- Code-switch handling
- Intent detection
- Social-engineering rules
- Confidence handling

---

## Workstream C — Risk / Security

Responsible for:

- Context engine
- Risk calibration
- Temporal smoothing
- Policy engine
- Verification gate
- Audit trail
- Security logic

---

## Workstream D — Application / UI

Responsible for:

- Backend APIs
- WebSocket/HTTP streaming
- SOC dashboard
- Risk visualization
- Transaction simulator
- Demo orchestration

---

# 30. API Design

## Start Session

```http
POST /sessions
```

Creates a call-analysis session.

---

## Audio Stream

```http
POST /sessions/{id}/audio
```

Uploads/appends an audio chunk.

Production target:

```text
WebSocket
```

MVP fallback:

```text
HTTP chunk upload
```

---

## Current Risk

```http
GET /sessions/{id}/risk
```

Example:

```json
{
  "risk": 93,
  "state": "CRITICAL",
  "confidence": 0.91,
  "degraded": false
}
```

---

## Events

```http
GET /sessions/{id}/events
```

Returns detected events and explanations.

---

## Action

```http
POST /sessions/{id}/action
```

Records:

- Policy recommendation
- Verification result
- Human/downstream decision
- Final simulated transaction state

---

# 31. Example Risk Object

```json
{
  "risk": 93,
  "state": "CRITICAL",
  "signals": {
    "synthetic_voice": {
      "risk": 86,
      "confidence": 0.94,
      "available": true
    },
    "injection": {
      "risk": 68,
      "confidence": 0.82,
      "available": true
    },
    "intent": {
      "risk": 91,
      "confidence": 0.88,
      "available": true
    },
    "context": {
      "risk": 78,
      "confidence": 1.0,
      "available": true
    }
  },
  "recommendation": "BLOCK_RECOMMENDED",
  "degraded": false
}
```

---

# 32. Tamper-Evident Audit Ledger (Blockchain-Ready Design)

Because the SIH theme is **Blockchain & Cybersecurity**, the project includes a dedicated integrity layer for security events, designed on blockchain principles.

**Terminology note (applying the same honesty standard used elsewhere in this document):** the MVP implements a **local hash-chained ledger** — sequential SHA-256 hashing with a previous-hash pointer, in the spirit of a Merkle/blockchain data structure. This is **not** a distributed or consensus-based blockchain network in the hackathon build; there is no multi-node consensus, no distributed ledger, and no cryptographic identity federation at MVP stage. It is a single-node, tamper-evident append-only log exposed through an adapter interface designed to be swapped for a real permissioned blockchain (§32.3) without changing the risk or policy engines. The system will not claim "blockchain" in the sense of a distributed ledger until that adapter is actually backed by one.

## 32.1 What Is Recorded

Only minimal, non-sensitive audit metadata is committed:

- Session pseudonymous identifier
- Event identifier and event type
- Timestamp
- Fused risk score and risk state
- Signal summary / reason codes
- Policy recommendation
- Verification status
- Human/downstream authorization result
- Simulated transaction identifier

Raw audio, transcripts, OTPs, passwords, caller phone numbers, and other unnecessary PII are **not written to the ledger**.

## 32.2 Integrity Flow

```text
RISK / POLICY EVENT
        |
        v
MINIMAL AUDIT RECORD
        |
        v
CANONICAL JSON
        |
        v
SHA-256 EVENT HASH
        |
        v
PREVIOUS HASH + CURRENT HASH
        |
        v
PERMISSIONED AUDIT LEDGER
        |
        v
TAMPER-EVIDENT FRAUD AUDIT TRAIL
```

Each event contains the hash of the previous event, creating a verifiable chain. Any modification or deletion of an earlier event changes subsequent hashes and is detectable during verification.

## 32.3 Hackathon Implementation

The MVP will implement a **hash-chained audit ledger** as the local deterministic demonstration layer. The ledger is exposed through a clean adapter so it can be replaced by a permissioned blockchain network without changing the risk engine or policy engine.

Production direction: integrate the adapter with **Hyperledger Fabric** or another permissioned enterprise ledger, with organization-level identities and endorsement policies.

## 32.4 Verification

The dashboard will provide:

```text
AUDIT INTEGRITY: VERIFIED
Events: 27
Chain: VALID
Last Block Hash: 7f3a...91c2
```

A demo tamper-check can deliberately modify one local event and show:

```text
AUDIT INTEGRITY: FAILED
Tampered Event: EVT-018
Chain Break Detected
```

This makes the blockchain component directly relevant to cybersecurity: it protects the integrity of the fraud-decision evidence rather than serving as decorative technology.

---

# 33. Privacy Architecture

The MVP follows a privacy-first approach.

## Raw Audio

Raw audio should be:

> Processed in memory where possible.

The MVP should avoid unnecessary persistent storage of raw call recordings.

---

## Stored Information

Where required for demonstration/audit:

- Risk scores
- Signal scores
- Confidence
- Detected events
- Policy decisions
- Timestamps
- Simulated transaction state

may be retained.

---

## Production Roadmap

Future versions can implement:

- On-device inference
- Feature-only storage
- Anonymized identifiers
- Encryption
- Strict retention policies
- Access controls
- Privacy-preserving analytics

---

# 34. Compliance Position

The project must not claim:

> "DPDP compliant"

or:

> "RBI certified"

merely because privacy controls exist.

Instead:

> **The architecture is designed with privacy and compliance requirements in mind, while formal DPDP Act, RBI, telecom, and other applicable regulatory reviews remain future production requirements.**

---

# 35. Security Considerations

The system itself must be protected against:

- Audio injection into the analysis pipeline
- API abuse
- Session hijacking
- Unauthorized dashboard access
- Manipulation of risk scores
- Replay of application events
- Unauthorized transaction-state changes
- Audit-log tampering or deletion

The authorization gate should be implemented independently enough that compromising a detector output does not directly authorize a financial transaction.

---

# 36. Adversarial Robustness of the Risk Logic Itself

The threat model in §35 covers attacks on the *system* (APIs, sessions, audit log). It does not cover attacks on the *risk logic's own design* — an attacker who understands how conversation-state accumulation (§12.4) and temporal smoothing (§15) work can attempt to steer the score rather than break the software.

## 36.1 Benign-Preamble Gaming

**Attack pattern:** the attacker opens with several turns of low-risk, benign conversation to build a low `RiskSmoothed(t-1)` baseline, then pivots sharply to the OTP/transfer request late in the call, relying on the smoothing term `(1 − α) × RiskSmoothed(t−1)` to dampen the spike.

**Mitigation:**
- **Hard override on high-severity intent combinations.** If `IntentRisk` crosses a fixed high threshold *and* includes `OTP_CREDENTIAL_REQUEST` or `FINANCIAL_TRANSFER` combined with `AUTHORITY_IMPERSONATION` or `URGENCY_PRESSURE`, the Policy Engine escalates to at least `VERIFY` immediately, bypassing temporal smoothing rather than waiting for the smoothed average to catch up. Smoothing reduces *noise-driven* alert flapping; it must not be allowed to reduce *sensitivity* to a genuine late-call pivot.
- **Asymmetric smoothing.** Rises in risk are smoothed less aggressively than falls (a higher effective α on upward movement), so risk climbs quickly but decays slowly — consistent with the principle in §15 that false alerts are cheaper than missed attacks for this use case.

## 36.2 Distributed / Multi-Session Gaming

**Attack pattern:** the same attacker (or coordinated group) splits a social-engineering attempt across multiple short calls or sessions, each individually low-risk, to avoid triggering per-session thresholds.

**Mitigation (MVP-scope acknowledgment):** the current architecture scores each session independently and has no cross-session caller-reputation memory. This is stated as an explicit **out-of-scope limitation for the MVP** (added to §38) rather than silently unaddressed. Phase 2 (§39) should add a caller/number-level reputation store that persists `HistoricalRisk` signals across sessions, not just within one.

## 36.3 Confidence Manipulation

**Attack pattern:** deliberately degrading audio quality (heavy compression, background noise) to push `ASRConfidence` and `VoiceSyntheticRisk` confidence low, hoping the system falls back toward `UNKNOWN` and treats the call as lower-priority.

**Mitigation:** this is why §12.5 and §14.3 already specify that low confidence must map to `IntentRisk = UNKNOWN` with **reduced overall confidence**, not reduced risk — and degraded mode (§14.4) is designed to surface `RISK CONFIDENCE LOW — INDEPENDENT VERIFICATION REQUIRED` rather than defaulting to a safe state. This section makes explicit that deliberate degradation should be treated as a suspicious signal in its own right in Phase 2, rather than a neutral one.

---

# 37. Key Risks

## Dataset Gap

Public anti-spoofing datasets may not adequately represent:

- Indian accents
- Hindi
- Kannada
- Code-switching
- Indian telecom conditions

This is an explicit research limitation.

---

## Model Generalization

A detector trained on known synthesis systems may perform poorly against unseen voice-generation systems.

Therefore:

> Unseen synthesis systems should be included in evaluation whenever possible.

---

## ASR Error

Poor ASR can reduce intent-detection quality.

This is why:

```text
ASR Confidence
```

is explicitly included in the risk architecture.

---

## False Positives

Accented or noisy genuine speech may produce elevated synthetic-voice scores.

Performance must therefore be reported separately for:

- Clean speech
- Indian-accented speech
- Noisy speech
- Phone-quality speech
- Compressed speech

---

## Real-Time Hardware

Hackathon hardware may not meet all latency targets.

The system therefore has model and demo fallbacks.

---

## Scope Creep

The following remain outside the MVP:

- Full telecom integration
- Banking SDK
- 80+ languages
- Edge inference
- Advanced behavioral profiling
- Watermark infrastructure

---

# 38. Limitations

The system has several important limitations.

1. A synthetic-voice detector cannot guarantee that every AI-generated voice will be detected.
2. A genuine human voice can still be used in a social-engineering attack.
3. A low-risk voice does not guarantee a safe caller.
4. ASR errors can affect intent detection.
5. Context information may be simulated in the hackathon MVP.
6. Replay detection does not constitute universal liveness detection.
7. Risk thresholds require validation.
8. Fusion performance depends on the quality and diversity of evaluation data.
9. Indian-language performance requires additional representative datasets.
10. High risk means **strong evidence requiring intervention**, not definitive proof of fraud.
11. The MVP scores each call session independently; it has no cross-session caller-reputation memory, so a social-engineering attempt deliberately split across multiple low-risk sessions (see §36.2) is not detected by the MVP. This is a stated Phase 2 gap, not a solved problem.
12. The fusion model is trained on constructed/combined scenarios (see §14.1.1), not on recorded real-world joint attacks, so its calibration reflects plausible signal correlations rather than observed fraud patterns.

Most importantly:

> **No signal is not the same as no risk.**

---

# 39. Future Roadmap

## Phase 1 — Hackathon MVP

- AASIST
- Replay/injection analysis
- faster-whisper
- Intent engine
- Context simulator
- Calibrated risk engine
- Policy engine
- Dashboard
- Simulated transaction protection

---

## Phase 2 — Production Prototype

- Larger Indian-language datasets
- Better code-switch handling
- Real transaction-risk integrations
- Production WebSocket architecture
- Better replay/injection detection
- Model monitoring
- Model drift detection

---

## Phase 3 — Banking / Enterprise Integration

- Banking APIs
- Contact-center integrations
- Telecom gateway integrations
- Enterprise identity systems
- MFA/callback systems
- Security-operation integrations

---

## Phase 4 — Privacy & Edge

- On-device inference
- Edge AI
- Feature-only logging
- Secure model deployment
- Privacy-preserving analytics

---

## Phase 5 — Authorized AI Voice Verification

Future versions may incorporate:

- Cryptographic voice-agent identity
- Watermarking
- Authorized AI-agent verification
- Trusted IVR identification

This would allow the system to distinguish between:

```text
Unauthorized synthetic voice
```

and:

```text
Authorized AI-generated voice
```

---

# 40. Final Product Flow

The complete user journey is:

```text
CALL STARTS
     ↓
AUDIO STREAM
     ↓
VOICE ACTIVITY DETECTION
     ↓
┌───────────────────────────────┐
│ Voice Integrity               │
│                               │
│ • Synthetic Voice             │
│ • Replay                      │
│ • Injection                   │
│ • Stream Integrity            │
└───────────────────────────────┘
     ↓
┌───────────────────────────────┐
│ Conversation AI               │
│                               │
│ • ASR                         │
│ • Intent                      │
│ • Social Engineering          │
│ • Code Switching              │
└───────────────────────────────┘
     ↓
┌───────────────────────────────┐
│ Context Engine                │
│                               │
│ • Caller Trust                │
│ • Transaction Value           │
│ • Call Origin                 │
│ • History                     │
└───────────────────────────────┘
     ↓
CALIBRATED RISK FUSION
     ↓
0–100 RISK
     ↓
TEMPORAL SMOOTHING
     ↓
POLICY ENGINE
     ↓
┌─────────┬─────────┬──────────┬─────────────────┐
│  ALLOW  │  WARN   │  VERIFY  │ BLOCK_RECOMMENDED│
└─────────┴─────────┴──────────┴─────────────────┘
                                      ↓
                            TRANSACTION PAUSED
                                      ↓
                           INDEPENDENT VERIFICATION
                                      ↓
                         HUMAN / DOWNSTREAM GATE
                                      ↓
                         SIMULATED TRANSACTION
                                      ↓
                              AUDIT TRAIL
```

---

# 41. Core Differentiator

The system's strongest differentiator is not simply:

> "We detect AI voices."

It is:

> **"We determine whether a voice-based interaction is becoming dangerous by combining voice authenticity, replay/injection evidence, conversational intent, and transaction context in real time."**

For example:

```text
Voice Risk                 86
Replay/Injection Risk      68
Intent Risk                91
Context Risk               78
                           ───
Calibrated Overall Risk    93
```

The system then turns that intelligence into an actionable security workflow:

```text
CRITICAL
   ↓
BLOCK_RECOMMENDED
   ↓
PAUSE TRANSACTION
   ↓
INDEPENDENT VERIFICATION
   ↓
AUTHORIZED DECISION
```

This makes the project a **voice fraud prevention firewall**, rather than merely another deepfake classifier.

---

# 42. Success Definition

The MVP will be considered successful if it can demonstrate, end-to-end, that:

1. A genuine call can be analyzed continuously.
2. A synthetic/cloned call produces elevated voice-risk evidence.
3. Replay/injection anomalies can be identified where applicable.
4. High-risk conversational intent can be detected.
5. Transaction context changes the resulting risk.
6. Multiple signals produce a calibrated risk score.
7. Risk is stable enough for practical policy decisions.
8. The dashboard clearly explains why the call was flagged.
9. A simulated high-risk transaction is paused before completion.
10. The final transaction decision passes through an independent authorization/verification gate.
11. The system remains explicit about degraded or simulated components.
12. Evaluation results are reported honestly across different languages, channels, attack types, and speakers.
13. Audit events can be cryptographically verified and tampering with the audit chain is detected.

---

# 43. One-Line Pitch

> **A real-time voice fraud firewall that detects synthetic and injected speech, understands social-engineering intent, evaluates transaction context, and stops high-risk impersonation attempts before sensitive actions are completed.**