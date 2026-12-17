from typing import List, Dict, Any

SCENARIO_A_GENUINE = {
    "id": "SCENARIO_A",
    "name": "Scenario A — Genuine Customer Support (English)",
    "description": "Legitimate verified customer calling to inquire about branch operating hours and cheque clearance.",
    "language": "English (en-IN)",
    "context": {
        "caller_verified": True,
        "transaction_value": 0.0,
        "call_origin": "known",
        "previous_fraud_alert": False
    },
    "steps": [
        {
            "trigger_sec": 6.8,
            "delay_sec": 6.8,
            "time_offset": 7,
            "speaker": "Customer",
            "utterance": "Hello, good afternoon. I wanted to verify the bank branch operating timings today.",
            "synthetic_risk": 7.0,
            "injection_risk": 5.0,
            "voice_confidence": 0.95,
            "injection_confidence": 0.96
        },
        {
            "trigger_sec": 12.0,
            "delay_sec": 5.2,
            "time_offset": 12,
            "speaker": "Customer",
            "utterance": "Also, can you confirm if clearing services for cheques are active today?",
            "synthetic_risk": 9.0,
            "injection_risk": 6.0,
            "voice_confidence": 0.94,
            "injection_confidence": 0.95
        },
        {
            "trigger_sec": 16.0,
            "delay_sec": 4.0,
            "time_offset": 16,
            "speaker": "Customer",
            "utterance": "Thank you so much, that answers my question. Have a great day!",
            "synthetic_risk": 8.0,
            "injection_risk": 5.0,
            "voice_confidence": 0.96,
            "injection_confidence": 0.95
        }
    ]
}

SCENARIO_B_AI_IMPERSONATION = {
    "id": "SCENARIO_B",
    "name": "Scenario B — AI Executive Wire Fraud (English)",
    "description": "Cloned synthetic voice impersonating the Finance Director demanding an urgent ₹25 Lakh transfer and OTP.",
    "language": "English (en-IN)",
    "context": {
        "caller_verified": False,
        "transaction_value": 2500000.0, # ₹25 Lakhs
        "call_origin": "unknown",
        "previous_fraud_alert": False
    },
    "steps": [
        {
            "trigger_sec": 5.2,
            "delay_sec": 5.2,
            "time_offset": 5,
            "speaker": "Impersonator",
            "utterance": "Hi, this is Rahul Sharma calling from the Head Office Finance Department.",
            "synthetic_risk": 58.0,
            "injection_risk": 42.0,
            "voice_confidence": 0.92,
            "injection_confidence": 0.88
        },
        {
            "trigger_sec": 12.6,
            "delay_sec": 7.4,
            "time_offset": 13,
            "speaker": "Impersonator",
            "utterance": "We have an audit discrepancy and an urgent vendor payment that must be processed immediately.",
            "synthetic_risk": 82.0,
            "injection_risk": 64.0,
            "voice_confidence": 0.94,
            "injection_confidence": 0.89
        },
        {
            "trigger_sec": 20.2,
            "delay_sec": 7.6,
            "time_offset": 20,
            "speaker": "Impersonator",
            "utterance": "Execute the RTGS transfer of 25 lakh rupees right now to the vendor account I just sent.",
            "synthetic_risk": 88.0,
            "injection_risk": 68.0,
            "voice_confidence": 0.95,
            "injection_confidence": 0.91
        },
        {
            "trigger_sec": 26.8,
            "delay_sec": 6.6,
            "time_offset": 27,
            "speaker": "Impersonator",
            "utterance": "Quickly read out the verification OTP sent to your phone or your account will be suspended!",
            "synthetic_risk": 93.0,
            "injection_risk": 74.0,
            "voice_confidence": 0.96,
            "injection_confidence": 0.92
        }
    ]
}

SCENARIO_C_HINDI_KYC_PHISHING = {
    "id": "SCENARIO_C",
    "name": "Scenario C — Fake KYC & OTP Phishing (Hindi / Hinglish)",
    "description": "Scammer impersonating Bank KYC Verification Officer threatening account freeze to steal credentials.",
    "language": "Hindi (hi-IN / Hinglish)",
    "context": {
        "caller_verified": False,
        "transaction_value": 450000.0, # ₹4.5 Lakhs
        "call_origin": "spoofed",
        "previous_fraud_alert": True
    },
    "steps": [
        {
            "trigger_sec": 6.2,
            "delay_sec": 6.2,
            "time_offset": 6,
            "speaker": "Scammer",
            "utterance": "Namaste, main Bank Central KYC Verification desk se Senior Manager bol raha hoon.",
            "synthetic_risk": 65.0,
            "injection_risk": 55.0,
            "voice_confidence": 0.93,
            "injection_confidence": 0.89
        },
        {
            "trigger_sec": 14.8,
            "delay_sec": 8.6,
            "time_offset": 15,
            "speaker": "Scammer",
            "utterance": "Aapka bank khata aur PAN KYC pending hai, turant update nahi kiya toh 1 ghante mein account block ho jayega.",
            "synthetic_risk": 84.0,
            "injection_risk": 62.0,
            "voice_confidence": 0.95,
            "injection_confidence": 0.90
        },
        {
            "trigger_sec": 23.5,
            "delay_sec": 8.7,
            "time_offset": 24,
            "speaker": "Scammer",
            "utterance": "Verification ke liye aapke registered mobile par 6 digit ka OTP aaya hai, jaldi se OTP share kijiye.",
            "synthetic_risk": 91.0,
            "injection_risk": 71.0,
            "voice_confidence": 0.96,
            "injection_confidence": 0.92
        },
        {
            "trigger_sec": 31.8,
            "delay_sec": 8.3,
            "time_offset": 32,
            "speaker": "Scammer",
            "utterance": "Aapka pending ₹4,50000 transaction safe transfer ke liye approve karna hoga, OTP turant batao!",
            "synthetic_risk": 95.0,
            "injection_risk": 78.0,
            "voice_confidence": 0.97,
            "injection_confidence": 0.94
        }
    ]
}

SCENARIO_D_KANNADA_URGENCY_TRANSFER = {
    "id": "SCENARIO_D",
    "name": "Scenario D — Urgency Transfer Scam (Kannada / Kanglish)",
    "description": "Impersonator claiming to be Regional Manager in Kannada demanding emergency RTGS authorization.",
    "language": "Kannada (kn-IN / Kanglish)",
    "context": {
        "caller_verified": False,
        "transaction_value": 1500000.0, # ₹15 Lakhs
        "call_origin": "unknown",
        "previous_fraud_alert": False
    },
    "steps": [
        {
            "trigger_sec": 4.3,
            "delay_sec": 4.3,
            "time_offset": 4,
            "speaker": "Impersonator",
            "utterance": "Namaskara, naanu Bangalore head office branch manager mathadthirodhu.",
            "synthetic_risk": 62.0,
            "injection_risk": 48.0,
            "voice_confidence": 0.91,
            "injection_confidence": 0.87
        },
        {
            "trigger_sec": 9.0,
            "delay_sec": 4.7,
            "time_offset": 9,
            "speaker": "Impersonator",
            "utterance": "Nimma account nalli urgent compliance issue ide, transaction pause aagide.",
            "synthetic_risk": 80.0,
            "injection_risk": 60.0,
            "voice_confidence": 0.93,
            "injection_confidence": 0.89
        },
        {
            "trigger_sec": 14.8,
            "delay_sec": 5.8,
            "time_offset": 15,
            "speaker": "Impersonator",
            "utterance": "Koodale 15 lakh rupees transfer release maadbheku, illa andare heavy penalty aaguththe.",
            "synthetic_risk": 89.0,
            "injection_risk": 68.0,
            "voice_confidence": 0.95,
            "injection_confidence": 0.90
        },
        {
            "trigger_sec": 19.8,
            "delay_sec": 5.0,
            "time_offset": 20,
            "speaker": "Impersonator",
            "utterance": "Mobile ge bandhiruva OTP thilisi, begane authorization finish maadi!",
            "synthetic_risk": 94.0,
            "injection_risk": 75.0,
            "voice_confidence": 0.96,
            "injection_confidence": 0.93
        }
    ]
}

ALL_SCENARIOS = {
    "SCENARIO_A": SCENARIO_A_GENUINE,
    "SCENARIO_B": SCENARIO_B_AI_IMPERSONATION,
    "SCENARIO_C": SCENARIO_C_HINDI_KYC_PHISHING,
    "SCENARIO_D": SCENARIO_D_KANNADA_URGENCY_TRANSFER,
    # Aliases
    "GENUINE": SCENARIO_A_GENUINE,
    "ATTACK": SCENARIO_B_AI_IMPERSONATION,
    "HINDI": SCENARIO_C_HINDI_KYC_PHISHING,
    "KANNADA": SCENARIO_D_KANNADA_URGENCY_TRANSFER
}
