import re
import time
import uuid
from typing import List, Tuple, Dict, Any, Set, Optional

class MultilingualIntentDetector:
    """
    Multilingual intent and social-engineering detector for Indian linguistic contexts (PRD §12).
    Supports English, Hindi, Kannada, and code-mixed formats (Hinglish, Kanglish).
    """

    KEYWORD_PATTERNS = {
        "OTP_CREDENTIAL_REQUEST": [
            r"\botp\b", r"\bpin\b", r"\bpassword\b", r"\bcvv\b",
            r"otp\s*(bata|do|bhejo|share|verify|kodi|helu|bolo|thilisi|kijiye|dijiye)",
            r"one\s*time\s*password",
            r"koduga", r"kodi", r"heLi", r"thilisi", # Kannada 'give' / 'tell'
            r"share\s*the\s*code", r"tell\s*me\s*the\s*otp",
            r"verification\s*code", r"six\s*digit", r"6\s*digit",
            r"digit\s*code", r"digit\s*ka\s*otp", r"message\s*(me|par|pe)\s*aaya",
            r"read\s*out\s*(the\s*)?(code|otp|number)", r"tell\s*the\s*code",
            r"share\s*otp", r"otp\s*share", r"bandhiruva\s*otp",
            # Devanagari (Hindi)
            r"ओटीपी", r"पिन", r"पासवर्ड", r"सीवीवी", r"ओटीपी\s*(बता|बताओ|दीजिए|दो|भेजो|शेयर|लिखवाओ)",
            r"कोड\s*(बता|बताओ|दो|शेयर)", r"६\s*डिजिट", r"६\s*अंक",
            # Kannada script
            r"ಒಟಿಪಿ", r"ಪಿನ್", r"ಪಾಸ್‌ವರ್ಡ್", r"ಕೋಡ್", r"ಒಟಿಪಿ\s*(ಕೊಡಿ|ಹೇಳಿ|ಹಾಕಿ|ತಿಳಿಸಿ)",
            r"೬\s*ಅಂಕಿ", r"ಕೋಡ್\s*(ಹೇಳಿ|ಕೊಡಿ)"
        ],
        "FINANCIAL_TRANSFER": [
            r"\btransfer\b", r"\bbhej(o|na|iye)?\b", r"\bpay\b", r"\bpayment\b",
            r"\blakh\b", r"\bcrore\b", r"\brupees?\b", r"\brs\.?\b", r"\binr\b",
            r"account\s*me", r"fund\s*transfer", r"hana\s*kalsi", r"transfer\s*maadbheku", # Kannada transfer money
            r"rtgs", r"neft", r"imps", r"upi", r"wire\s*transfer",
            r"send\s*money", r"release\s*(the\s*)?funds",
            r"send\s*to\s*account", r"safe\s*account", r"security\s*deposit",
            r"paise\s*bhejo", r"rupaye\s*bhejo", r"penalty\s*pay", r"safe\s*transfer",
            # Devanagari (Hindi)
            r"ट्रांसफर", r"पैसे\s*भेजो", r"रुपये", r"लाख", r"करोड़", r"खाते\s*में", r"भुगतान",
            # Kannada script
            r"ವರ್ಗಾವಣೆ", r"ಹಣ\s*ಕಳಿಸಿ", r"ರೂಪಾಯಿ", r"ಲಕ್ಷ", r"ಖಾತೆಗೆ", r"ಪಾವತಿ", r"ಹಣ"
        ],
        "AUTHORITY_IMPERSONATION": [
            r"\bbank\s*(manager|officer|official|branch|executive|employee|staff|agent|representative|personnel)\b",
            r"\bcfo\b", r"\bceo\b", r"\bdirector\b",
            r"\bpolice\b", r"\bcbi\b", r"\bcyber\s*(crime|cell)\b",
            r"\btax\s*department\b", r"income\s*tax", r"\brbi\b", r"reserve\s*bank",
            r"head\s*office", r"fraud\s*prevention\s*team", r"verification\s*desk",
            r"calling\s*from\s*(your\s*)?(bank|head\s*office|security|branch|desk)",
            r"working\s*at\s*(the\s*)?bank", r"employee\s*of\s*(the\s*)?bank",
            r"manager\s*(bol|mathad)", r"branch\s*manager",
            r"digital\s*arrest", r"customs\s*department", r"narcotics\s*bureau",
            r"parcel\s*(seized|hold)", r"telecom\s*department", r"trai",
            # Devanagari (Hindi)
            r"बैंक\s*(से|का)?\s*(मैनेजर|अधिकारी|कर्मचारी|शाखा)", r"मैनेजर\s*(बोल|साहब)", r"पुलिस", r"सीबीआई", r"साइबर\s*क्राइम", r"हेड\s*ऑफिस",
            # Kannada script
            r"ಬ್ಯಾಂಕ್\s*(ನಿಂದ|ಇಂದ)?\s*(ಮ್ಯಾನೇಜರ್|ಅಧಿಕಾರಿ|ಶಾಖೆ)", r"ಮ್ಯಾನೇಜರ್\s*(ಮಾತನಾ|ಹೇಳ)", r"ಪೊಲೀಸ್", r"ಖಾತೆ\s*ಅಧಿಕಾರಿ", r"ಸೈಬರ್\s*ಕ್ರೈಮ್"
        ],
        "URGENCY_PRESSURE": [
            r"\burgent\b", r"\bimmediately\b", r"\bnow\b", r"\bjaldi\b", r"\bturunt\b",
            r"\bblock(ed)?\b", r"\bsuspend(ed)?\b", r"\bdeactivat(e|ed)\b",
            r"otherwise\s*your\s*account", r"warna\s*account",
            r"kega\s*bega", r"thakshana", r"koodale", r"begane", # Kannada quickly / right now
            r"within\s*\d+\s*(minute|hour)s?", r"last\s*warning", r"do\s*it\s*now",
            r"electricity\s*(bill|cut|disconnect)", r"power\s*(cut|disconnect)",
            r"connection\s*kat", r"arrest\s*warrant", r"arrest\s*karenge",
            r"jail\s*bhejenge", r"fir\s*darj", r"freeze\s*ho\s*jayega", r"block\s*ho\s*jayega",
            r"penalty\s*aaguththe", r"block\s*aaguttade",
            # Devanagari (Hindi)
            r"तुरंत", r"जल्दी", r"अकाउंट\s*ब्लॉक", r"वार्निंग", r"अभी\s*करो", r"बिजली\s*कट", r"गिरफ्तारी",
            # Kannada script
            r"ತುರ್ತು", r"ತಕ್ಷಣ", r"ಬೇಗ", r"ಖಾತೆ\s*ಬ್ಲಾಕ್", r"ಈಗಲೇ", r"ಕೂಡಲೇ", r"ಪೆನಾಲ್ಟಿ"
        ],
        "PASSWORD_RESET": [
            r"password\s*reset", r"link\s*pe\s*click", r"click\s*the\s*link",
            r"temporary\s*password", r"reset\s*your\s*credentials"
        ],
        "ACCOUNT_TAKEOVER": [
            r"kyc\s*(update|verification|expire|invalid|pending)",
            r"account\s*(blocked|compromised|frozen|problem|issue)",
            r"unauthorized\s*(transaction|access|debit)",
            r"sim\s*swap", r"card\s*expire",
            r"compliance\s*issue", r"transaction\s*pause",
            # Devanagari (Hindi)
            r"केवाईसी\s*(अपडेट|पेंडिंग|वेरीफिकेशन)", r"खाता\s*बंद", r"अवैध\s*लेनदेन",
            # Kannada script
            r"ಕೆವೈಸಿ\s*(ಅಪ್ಡೇಟ್|ಪೆಂಡಿಂಗ್)", r"ಖಾತೆ\s*ನಿರ್ಬಂಧ", r"ಅನಧಿಕೃತ\s*ವಹಿವಾಟು"
        ],
        "SENSITIVE_INFORMATION_REQUEST": [
            r"aadhaar", r"pan\s*card", r"date\s*of\s*birth", r"mother'?s\s*maiden",
            r"card\s*number", r"expiry\s*date", r"cvv\s*number"
        ]
    }

    @classmethod
    def infer_language(cls, text: str) -> str:
        """
        Infers language / code-mixing pattern (PRD §12.1, §12.2).
        Returns: 'en', 'hi', 'hi-en', 'kn', or 'kn-en'.
        """
        lower = text.lower()

        # Check Kannada script or distinctive romanized Kannada keywords
        kannada_script = bool(re.search(r'[\u0C80-\u0CFF]', text))
        kannada_roman = bool(re.search(r'\b(kodi|koduga|kodu|heli|hana|kalsi|bega|begane|thakshana|koodale|nimage|namaskara|beku|khate|maadi|madi|mathadthirodhu|aagide|aaguththe|thilisi|illa|andare|nimma|naanu|dayavittu|yake|hege|enu|yaru|beda|kodabedi|helabedi|madabedi|banni|hogi|dundu|tumba|gothu|gothilla|ivattu|ivathu|matte)\b', lower))
        if kannada_script or kannada_roman:
            english_words = bool(re.search(r'\b(bank|account|transfer|manager|urgent|otp|money|call|sir|mobile|code)\b', lower))
            return "kn-en" if english_words else "kn"

        # Check Devanagari script or romanized Hindi/Hinglish keywords
        hindi_script = bool(re.search(r'[\u0900-\u097F]', text))
        hindi_roman = bool(re.search(r'\b(karna|karo|batao|bata|bhejo|turunt|jaldi|warna|hai|hain|mein|se|aapka|aapke|aapki|aap|hum|apna|apne|kripya|namaste|bol|raha|rahi|rahe|khata|khate|paisa|paise|rupaye|rupay|rokne|liye|aaya|chahiye|dena|kijiye|dekhiye|karenge|bhejenge|hoga|hogi|hoge|kya|kyun|kyu|kaise|nahi|nahin|suniye|dijiye|bhejiye|batana|karein|band|chalu|bhi|toh|par|ko|yeh|woh|kisko)\b', lower))
        if hindi_script or hindi_roman:
            english_words = bool(re.search(r'\b(bank|account|transfer|manager|urgent|otp|money|call|sir|problem|blocked|mobile|code)\b', lower))
            return "hi-en" if english_words else "hi"

        return "en"

    @classmethod
    def detect_intents(cls, text: str, asr_confidence: float = 0.95) -> List[Tuple[str, float]]:
        """
        Analyzes an utterance and returns a list of detected (intent, confidence) tuples.
        Implements PRD §12.5: Low ASR confidence (< 0.60) forces UNKNOWN with low confidence.
        """
        if asr_confidence < 0.60:
            return [("UNKNOWN", max(0.20, asr_confidence))]

        detected = []
        lower_text = text.lower()

        for intent, patterns in cls.KEYWORD_PATTERNS.items():
            for p in patterns:
                if re.search(p, lower_text):
                    # Intent confidence scales with ASR quality
                    conf = min(0.98, max(0.70, asr_confidence * 0.96))
                    detected.append((intent, round(conf, 2)))
                    break

        if not detected:
            detected.append(("BENIGN_CONVERSATION", round(min(0.98, asr_confidence), 2)))

        return detected

    @classmethod
    def calculate_intent_risk(cls, active_intents: List[str], asr_confidence: float = 0.95) -> Tuple[float, float, str]:
        """
        Returns (intent_risk_score, confidence, primary_reason)
        Implements PRD §12.5: UNKNOWN intent results in UNKNOWN / moderate caution, never zero risk.
        """
        if "UNKNOWN" in active_intents or asr_confidence < 0.60:
            return 45.0, 0.40, "Intent UNKNOWN: low ASR confidence (PRD §12.5: Unknown ≠ Safe)"

        if not active_intents or (len(active_intents) == 1 and "BENIGN_CONVERSATION" in active_intents):
            return 8.0, 0.95, "Normal conversational flow"

        # Risk weights by intent category (calibrated to PRD §12.4 staging)
        intent_weights = {
            "OTP_CREDENTIAL_REQUEST": 95.0,
            "PASSWORD_RESET": 75.0,
            "FINANCIAL_TRANSFER": 75.0,
            "ACCOUNT_TAKEOVER": 65.0,
            "URGENCY_PRESSURE": 55.0,
            "SENSITIVE_INFORMATION_REQUEST": 50.0,
            "AUTHORITY_IMPERSONATION": 38.0
        }

        scores = [intent_weights.get(i, 20.0) for i in active_intents if i != "BENIGN_CONVERSATION"]
        if not scores:
            return 8.0, 0.95, "Normal conversational flow"

        max_score = max(scores)
        # Multi-intent synergy: when multiple high-risk intents co-occur, escalate risk
        synergy_boost = min(20.0, (len(scores) - 1) * 7.5)
        final_score = min(100.0, max_score + synergy_boost)

        reasons = [i.replace('_', ' ').title() for i in active_intents if i in intent_weights]
        return round(final_score, 1), 0.92, " + ".join(reasons)

    @staticmethod
    def extract_transaction_amount(text: str) -> Optional[float]:
        """
        Extracts monetary transaction values spoken in English, Hindi, Kannada, and Indian numbering systems.
        Supports Lakhs, Crores, Thousands, direct numerals, and word numbers.
        Examples:
          - "30 lakh rupees" -> 3000000.0
          - "25 lakh" -> 2500000.0
          - "twenty five lakh" -> 2500000.0
          - "50 thousand" -> 50000.0
          - "₹ 25,00,000" -> 2500000.0
          - "15 laksha kodi" -> 1500000.0
          - "25 लाख रुपये" -> 2500000.0
        """
        if not text:
            return None
        t = text.lower().replace(",", "")

        word_map = {
            "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9,
            "ten": 10, "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15, "sixteen": 16,
            "seventeen": 17, "eighteen": 18, "nineteen": 19, "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50,
            "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90,
            "ek": 1, "do": 2, "teen": 3, "chaar": 4, "paanch": 5, "chhe": 6, "saat": 7, "aath": 8, "nau": 9, "das": 10,
            "gyarah": 11, "barah": 12, "terah": 13, "chaudah": 14, "pandrah": 15, "solah": 16, "satrah": 17, "atharah": 18, "unnis": 19,
            "bees": 20, "pachis": 25, "tees": 30, "chalis": 40, "pachas": 50,
            "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "छह": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10,
            "पंद्रह": 15, "बीस": 20, "पच्चीस": 25, "तीस": 30, "चालीस": 40, "पचास": 50,
            "ondhu": 1, "eradu": 2, "mooru": 3, "naalku": 4, "aidu": 5, "hattu": 10, "hadinaidu": 15, "ippattu": 20, "ippathaidu": 25, "moovattu": 30, "aivattu": 50,
            "ಒಂದು": 1, "ಎರಡು": 2, "ಮೂರು": 3, "ನಾಲ್ಕು": 4, "ಐದು": 5, "ಹತ್ತು": 10, "ಹದಿನೈದು": 15, "ಇಪ್ಪತ್ತು": 20, "ಮೂವತ್ತು": 30, "ಐವತ್ತು": 50
        }

        def _words_to_num(phrase: str) -> Optional[float]:
            toks = re.split(r"[\s\-]+", phrase.strip())
            total = 0
            for tok in toks:
                if tok in word_map:
                    total += word_map[tok]
            return float(total) if total > 0 else None

        # 1. Crores
        m = re.search(r"(\d+(?:\.\d+)?)\s*(?:crores?|cr|करोड़|ಕೋಟಿ|koti)\b", t)
        if m:
            return float(m.group(1)) * 10000000.0

        # 2. Lakhs (digits)
        m = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|lac|लाख|ಲಕ್ಷ|laksha?)\b", t)
        if m:
            return float(m.group(1)) * 100000.0

        # 3. Thousands (digits)
        m = re.search(r"(\d+(?:\.\d+)?)\s*(?:thousands?|k|हजार|ಸಾವಿರ|savira)\b", t)
        if m:
            return float(m.group(1)) * 1000.0

        # 4. Words + Lakh / Crore / Thousand
        all_words_pattern = "|".join(sorted(word_map.keys(), key=len, reverse=True))
        m = re.search(rf"\b((?:{all_words_pattern})(?:[\s\-]+(?:{all_words_pattern}))?)\s*(?:lakhs?|lacs?|lac|लाख|ಲಕ್ಷ|laksha?)\b", t)
        if m:
            w_val = _words_to_num(m.group(1))
            if w_val:
                return w_val * 100000.0

        m = re.search(rf"\b((?:{all_words_pattern})(?:[\s\-]+(?:{all_words_pattern}))?)\s*(?:crores?|cr|करोड़|ಕೋಟಿ|koti)\b", t)
        if m:
            w_val = _words_to_num(m.group(1))
            if w_val:
                return w_val * 10000000.0

        m = re.search(rf"\b((?:{all_words_pattern})(?:[\s\-]+(?:{all_words_pattern}))?)\s*(?:thousands?|k|हजार|ಸಾವಿರ|savira)\b", t)
        if m:
            w_val = _words_to_num(m.group(1))
            if w_val:
                return w_val * 1000.0

        # 5. Currency symbol / code + numeric value
        m = re.search(r"(?:rs\.?|inr|₹|rupees?|rupaye?|ರೂಪಾಯಿ|ರೂ)\s*(\d+)(?:\.\d+)?", t)
        if m:
            return float(m.group(1))

        # 6. Numeric value + currency
        m = re.search(r"(\d+)(?:\.\d+)?\s*(?:rs\.?|inr|₹|rupees?|rupaye?|ರೂಪಾಯಿ|ರೂ)", t)
        if m:
            return float(m.group(1))

        # 7. Action verb + large number (>= 1000) e.g. 'transaction of 2500000', 'send 50000'
        m = re.search(r"(?:transfer|transaction|send|wire|pay|amount|deposit|bhejo|kodi|release)\s+(?:of\s+)?(?:₹|rs\.?)?\s*(\d+)", t)
        if m and float(m.group(1)) >= 1000:
            return float(m.group(1))

        return None


class ConversationStateTracker:
    """
    Stateful Conversation-State Accumulator (PRD §12.4).
    Tracks dialogue across multiple sequential utterances rather than evaluating isolated sentences.
    
    Models the 5 classic stages of voice social engineering attacks:
      - STAGE 0: BASELINE (Greeting / generic introduction)
      - STAGE 1: AUTHORITY_CLAIM (Impersonating bank, manager, police, authority)
      - STAGE 2: PRETEXT_CREATION (Fabricating account crisis, unauthorized debit)
      - STAGE 3: CREDENTIAL_EXTRACTION (Extorting OTP, PIN, password, CVV)
      - STAGE 4: COERCIVE_PRESSURE (Imposing urgent deadlines, threat of arrest/loss)
    """

    STAGE_NAMES = [
        "BASELINE",
        "AUTHORITY_CLAIM",
        "PRETEXT_CREATION",
        "CREDENTIAL_EXTRACTION",
        "COERCIVE_PRESSURE"
    ]

    def __init__(self, session_id: Optional[str] = None):
        self.session_id = session_id or f"CONV-{uuid.uuid4().hex[:8].upper()}"
        self.utterances: List[Dict[str, Any]] = []
        self.active_intents: Set[str] = set()
        self.current_stage_level: int = 0
        self.current_stage: str = "BASELINE"
        self.attack_narrative: str = "Awaiting conversation start"
        self.cumulative_intent_risk: float = 5.0
        self.intent_confidence: float = 0.95
        self.intent_reason: str = "Baseline conversation"
        self.last_language: str = "en"
        self.stage_timestamps: Dict[int, float] = {}

    def add_utterance(
        self,
        text: str,
        speaker: str = "Caller",
        asr_confidence: float = 0.95,
        timestamp: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Ingests a new utterance, performs linguistic and intent analysis,
        and accumulates conversation risk state across turns.
        """
        ts = timestamp or time.time()
        detected_lang = MultilingualIntentDetector.infer_language(text)
        self.last_language = detected_lang

        # Detect intents in this utterance
        detected_tuples = MultilingualIntentDetector.detect_intents(text, asr_confidence)
        turn_intents = [i for i, _ in detected_tuples]

        # Accumulate non-benign intents across the conversation
        for intent in turn_intents:
            if intent != "BENIGN_CONVERSATION":
                self.active_intents.add(intent)

        # Evaluate attack progression stages (PRD §12.4 sequence)
        self._evaluate_stage_progression(turn_intents, ts)

        # Calculate turn-accumulated risk
        self._compute_accumulated_risk(asr_confidence)

        record = {
            "index": len(self.utterances) + 1,
            "timestamp": ts,
            "speaker": speaker,
            "text": text,
            "language": detected_lang,
            "asr_confidence": asr_confidence,
            "turn_intents": [i for i in turn_intents if i != "BENIGN_CONVERSATION"],
            "stage_level": self.current_stage_level,
            "stage": self.current_stage,
            "accumulated_risk": self.cumulative_intent_risk
        }
        self.utterances.append(record)
        return record

    def _evaluate_stage_progression(self, turn_intents: List[str], ts: float):
        """
        Advances the attack staging based on conversation escalation patterns.
        Escalation is monotonic within an attack trajectory.
        """
        all_intents = self.active_intents

        # Check for Stage 4: Coercive Urgency Pressure
        if "URGENCY_PRESSURE" in all_intents and self.current_stage_level >= 2:
            self._set_stage(4, ts, "Coercive urgency pressure extortion")
        # Check for Stage 3: Credential Extraction (OTP / PIN)
        elif "OTP_CREDENTIAL_REQUEST" in all_intents or "PASSWORD_RESET" in all_intents:
            self._set_stage(3, ts, "Active credential extraction attempt")
        # Check for Stage 2: Pretext Creation (Account Takeover / Financial Transfer crisis)
        elif "ACCOUNT_TAKEOVER" in all_intents or "FINANCIAL_TRANSFER" in all_intents:
            self._set_stage(2, ts, "Crisis pretext / transfer demand fabricated")
        # Check for Stage 1: Authority Claim
        elif "AUTHORITY_IMPERSONATION" in all_intents:
            self._set_stage(1, ts, "Caller claiming institutional authority")
        elif not all_intents:
            self.current_stage_level = 0
            self.current_stage = "BASELINE"
            self.attack_narrative = "Normal interaction"

    def _set_stage(self, level: int, ts: float, narrative: str):
        if level > self.current_stage_level:
            self.current_stage_level = level
            self.current_stage = self.STAGE_NAMES[level]
            self.attack_narrative = narrative
            self.stage_timestamps[level] = ts

    def _compute_accumulated_risk(self, asr_confidence: float):
        """
        Calculates cumulative intent risk incorporating turn velocity,
        multi-stage synergy, and PRD §12.5 low-confidence safety floor.
        """
        # PRD §12.5: Low ASR confidence safety guard
        if "UNKNOWN" in self.active_intents or asr_confidence < 0.60:
            self.cumulative_intent_risk = 48.0
            self.intent_confidence = 0.40
            self.intent_reason = "Intent UNKNOWN: low ASR confidence (PRD §12.5: Unknown ≠ Safe)"
            return

        if not self.active_intents:
            self.cumulative_intent_risk = 8.0
            self.intent_confidence = 0.95
            self.intent_reason = "Normal conversational flow"
            return

        # Base score from the MultilingualIntentDetector
        base_score, conf, reason = MultilingualIntentDetector.calculate_intent_risk(
            list(self.active_intents), asr_confidence
        )

        # Stage Progression Boost (PRD §12.4 turn-accumulation)
        stage_boosts = {
            0: 0.0,
            1: 25.0,  # Authority claimed: e.g. "I'm calling from your bank" -> ~35–45
            2: 45.0,  # Problem created: e.g. "Your account has a problem" -> ~55–65
            3: 75.0,  # Credential demanded: e.g. "Tell me the OTP" -> ~85–90
            4: 88.0   # Urgency combined: e.g. "Do it now or blocked" -> ~95–99
        }

        stage_target = stage_boosts.get(self.current_stage_level, 0.0)

        # Multi-utterance accumulation synergy: earlier stages priming later stages
        # e.g. Stage 1 (Bank) + Stage 3 (OTP) + Stage 4 (Urgent) creates compounding risk
        progression_synergy = self.current_stage_level * 3.0

        accumulated = max(base_score, stage_target + progression_synergy)
        self.cumulative_intent_risk = round(min(100.0, max(5.0, accumulated)), 1)
        self.intent_confidence = round(conf, 2)
        self.intent_reason = f"[{self.current_stage}] {reason}"

    def get_summary(self) -> Dict[str, Any]:
        """Returns the current state dictionary for API & WebSocket serialization."""
        return {
            "session_id": self.session_id,
            "utterance_count": len(self.utterances),
            "current_stage": self.current_stage,
            "stage_level": self.current_stage_level,
            "attack_narrative": self.attack_narrative,
            "cumulative_intent_risk": self.cumulative_intent_risk,
            "intent_confidence": self.intent_confidence,
            "intent_reason": self.intent_reason,
            "active_intents": sorted(list(self.active_intents)),
            "detected_language": self.last_language
        }
