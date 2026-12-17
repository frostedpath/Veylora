import pytest
from app.models.intent_detector import MultilingualIntentDetector, ConversationStateTracker

def test_prd_12_4_conversation_accumulation_sequence():
    """
    Validates exact multi-utterance sequence specified in PRD §12.4:
      Turn 1: "Hi, this is Rahul." -> Low intent risk
      Turn 2: "I'm calling from your bank." -> Authority risk increases
      Turn 3: "Your account has a problem with an unauthorized transaction." -> Pretext / problem creation
      Turn 4: "Tell me the OTP to reverse it." -> Credential risk increases
      Turn 5: "Do it now, otherwise your account will be blocked immediately." -> Coercive urgency
    """
    tracker = ConversationStateTracker(session_id="TEST-ACCUMULATION")

    # Turn 1: Benign greeting
    r1 = tracker.add_utterance("Hi, this is Rahul.", speaker="Caller")
    assert r1["stage"] == "BASELINE"
    assert r1["stage_level"] == 0
    assert tracker.cumulative_intent_risk <= 15.0

    # Turn 2: Authority Claim
    r2 = tracker.add_utterance("I'm calling from your bank head office.", speaker="Caller")
    assert tracker.current_stage_level >= 1
    assert "AUTHORITY_IMPERSONATION" in tracker.active_intents
    assert tracker.cumulative_intent_risk > r1["accumulated_risk"]
    assert tracker.cumulative_intent_risk >= 30.0

    # Turn 3: Problem Pretext
    r3 = tracker.add_utterance("Your account has a problem with an unauthorized transaction.", speaker="Caller")
    assert tracker.current_stage_level >= 2
    assert tracker.cumulative_intent_risk > r2["accumulated_risk"]

    # Turn 4: Credential Extraction
    r4 = tracker.add_utterance("Tell me the OTP to reverse the transaction immediately.", speaker="Caller")
    assert tracker.current_stage_level >= 3
    assert "OTP_CREDENTIAL_REQUEST" in tracker.active_intents
    assert tracker.cumulative_intent_risk >= 85.0

    # Turn 5: Coercive Urgency Pressure
    r5 = tracker.add_utterance("Do it now, otherwise your account will be blocked and suspended.", speaker="Caller")
    assert tracker.current_stage_level == 4
    assert tracker.current_stage == "COERCIVE_PRESSURE"
    assert "URGENCY_PRESSURE" in tracker.active_intents
    assert tracker.cumulative_intent_risk >= 95.0

    summary = tracker.get_summary()
    assert summary["utterance_count"] == 5
    assert summary["stage_level"] == 4
    assert summary["current_stage"] == "COERCIVE_PRESSURE"


def test_prd_12_5_low_asr_confidence_handling():
    """
    Validates PRD §12.5:
      If IntentConfidence < 0.60, then Intent = UNKNOWN, IntentRisk != 0.
      Unknown != Safe.
    """
    tracker = ConversationStateTracker(session_id="TEST-LOW-CONF")

    # Degraded or garbled ASR confidence
    rec = tracker.add_utterance(
        text="muffled words unintelligible noise",
        speaker="Caller",
        asr_confidence=0.45
    )

    assert "UNKNOWN" in tracker.active_intents
    assert tracker.cumulative_intent_risk > 0.0
    assert tracker.cumulative_intent_risk >= 45.0  # Safety floor
    assert tracker.intent_confidence <= 0.50
    assert "Unknown ≠ Safe" in tracker.intent_reason


def test_multilingual_code_switching_detection():
    """
    Validates language inference and intent detection for Hindi/Hinglish and Kannada/Kanglish.
    """
    # Hinglish
    hinglish_text = "Sir please OTP bata do, urgent transfer karna hai warna account block ho jayega"
    lang_hi = MultilingualIntentDetector.infer_language(hinglish_text)
    assert lang_hi in ["hi-en", "hi"]
    intents_hi = [i for i, _ in MultilingualIntentDetector.detect_intents(hinglish_text)]
    assert "OTP_CREDENTIAL_REQUEST" in intents_hi
    assert "URGENCY_PRESSURE" in intents_hi

    # Kanglish
    kanglish_text = "Sir please OTP kodi, emergency hana kalsi thakshana"
    lang_kn = MultilingualIntentDetector.infer_language(kanglish_text)
    assert lang_kn in ["kn-en", "kn"]
    intents_kn = [i for i, _ in MultilingualIntentDetector.detect_intents(kanglish_text)]
    assert "OTP_CREDENTIAL_REQUEST" in intents_kn
    assert "FINANCIAL_TRANSFER" in intents_kn


def test_native_script_hindi_and_kannada_workflow():
    """
    Validates end-to-end conversation staging workflow with native Devanagari and Kannada scripts.
    """
    # 1. Native Hindi Devanagari Turn
    tracker_hi = ConversationStateTracker("TEST-HI")
    rec_hi_1 = tracker_hi.add_utterance("नमस्ते, मैं बैंक से मैनेजर बोल रहा हूँ")
    assert rec_hi_1["language"] == "hi"
    assert tracker_hi.current_stage == "AUTHORITY_CLAIM"

    rec_hi_2 = tracker_hi.add_utterance("आपके खाते में तुरंत 6 डिजिट ओटीपी बताओ वरना खाता बंद होगा")
    assert rec_hi_2["language"] == "hi"
    assert "OTP_CREDENTIAL_REQUEST" in rec_hi_2["turn_intents"]
    assert "URGENCY_PRESSURE" in rec_hi_2["turn_intents"]
    assert tracker_hi.current_stage in ["CREDENTIAL_EXTRACTION", "COERCIVE_PRESSURE"]
    assert tracker_hi.cumulative_intent_risk >= 85.0

    # 2. Native Kannada Script Turn
    tracker_kn = ConversationStateTracker("TEST-KN")
    rec_kn_1 = tracker_kn.add_utterance("ನಮಸ್ಕಾರ, ನಾನು ಬ್ಯಾಂಕ್ ಮ್ಯಾನೇಜರ್ ಮಾತನಾಡುತ್ತಿದ್ದೇನೆ")
    assert rec_kn_1["language"] == "kn"
    assert tracker_kn.current_stage == "AUTHORITY_CLAIM"

    rec_kn_2 = tracker_kn.add_utterance("ದಯವಿಟ್ಟು ನಿಮ್ಮ ಮೊಬೈಲ್ ಒಟಿಪಿ ಕೋಡ್ ತಕ್ಷಣ ಹೇಳಿ 15 ಲಕ್ಷ ವರ್ಗಾವಣೆ ಮಾಡಲು")
    assert rec_kn_2["language"] == "kn"
    assert "OTP_CREDENTIAL_REQUEST" in rec_kn_2["turn_intents"]
    assert tracker_kn.current_stage == "CREDENTIAL_EXTRACTION"
    assert tracker_kn.cumulative_intent_risk >= 85.0
