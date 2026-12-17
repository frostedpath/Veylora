"""
Real Speech Synthesizer for VEYLORA Demonstration Scenarios.
Uses Microsoft Edge Neural TTS voices (free, human-sounding neural TTS)
to generate high-fidelity human speech for English, Hindi, and Kannada.
"""

import asyncio
import os
import edge_tts

DATA_DIR = os.path.dirname(os.path.abspath(__file__))

SCENARIO_CLIPS = [
    {
        "filename": "sample_genuine_support.wav",
        "voice": "en-IN-NeerjaNeural",
        "text": (
            "Hello, good afternoon. I wanted to verify the bank branch operating timings today. "
            "Also, can you confirm if clearing services for cheques are active today? "
            "Thank you so much, that answers my question. Have a great day!"
        )
    },
    {
        "filename": "sample_ai_impersonation.wav",
        "voice": "en-IN-PrabhatNeural",
        "text": (
            "Hi, this is Rahul Sharma calling from the Head Office Finance Department. "
            "We have an audit discrepancy and an urgent vendor payment that must be processed immediately. "
            "Execute the RTGS transfer of twenty-five lakh rupees right now to the vendor account I just sent. "
            "Quickly read out the verification OTP sent to your phone or your account will be suspended!"
        )
    },
    {
        "filename": "sample_hindi_phishing.wav",
        "voice": "hi-IN-MadhurNeural",
        "text": (
            "नमस्ते, मैं बैंक सेंट्रल केवाईसी वेरिफिकेशन डेस्क से सीनियर मैनेजर बोल रहा हूँ। "
            "आपका बैंक खाता और पैन केवाईसी पेंडिंग है, तुरंत अपडेट नहीं किया तो एक घंटे में अकाउंट ब्लॉक हो जाएगा। "
            "वेरिफिकेशन के लिए आपके रजिस्टर्ड मोबाइल पर छेह डिजिट का ओटीपी आया है, जल्दी से ओटीपी शेयर कीजिये। "
            "आपका पेंडिंग साढ़े चार लाख रुपयों का ट्रांजैक्शन सेफ ट्रांसफर के लिए अप्रूव करना होगा, ओटीपी तुरंत बताओ!"
        )
    },
    {
        "filename": "sample_kannada_transfer.wav",
        "voice": "kn-IN-GaganNeural",
        "text": (
            "ನಮಸ್ಕಾರ, ನಾನು ಬೆಂಗಳೂರು ಹೆಡ್ ಆಫೀಸ್ ಬ್ರಾಂಚ್ ಮ್ಯಾನೇಜರ್ ಮಾತಾಡ್ತಿರೋದು. "
            "ನಿಮ್ಮ ಅಕೌಂಟ್ ನಲ್ಲಿ ಅರ್ಜೆಂಟ್ ಕಂಪ್ಲೈಯನ್ಸ್ ಇಶ್ಯೂ ಇದೆ, ಟ್ರಾನ್ಸಾಕ್ಷನ್ ಪಾಸ್ ಆಗಿದೆ. "
            "ಕೂಡಲೇ ಹದಿನೈದು ಲಕ್ಷ ರೂಪಾಯಿ ಟ್ರಾನ್ಸಫರ್ ರಿಲೀಸ್ ಮಾಡ್ಬೇಕು, ಇಲ್ಲ ಅಂದರೆ ಹೆವಿ ಪೆನಾಲ್ಟಿ ಆಗುತ್ತೆ. "
            "ಮೊಬೈಲ್ ಗೆ ಬಂದಿರುವ ಓಟಿಪಿ ತಿಳಿಸಿ, ಬೇಗನೇ ಆಥರೈಸೇಶನ್ ಫಿನಿಶ್ ಮಾಡಿ!"
        )
    }
]

async def generate_speech():
    print(f"Generating realistic neural speech files into: {DATA_DIR}")
    for clip in SCENARIO_CLIPS:
        dest_path = os.path.join(DATA_DIR, clip["filename"])
        print(f"Synthesizing [{clip['voice']}] -> {clip['filename']}...")
        communicate = edge_tts.Communicate(clip["text"], clip["voice"])
        await communicate.save(dest_path)
        size_kb = os.path.getsize(dest_path) / 1024
        print(f"  [OK] Created {clip['filename']} ({size_kb:.1f} KB)")

if __name__ == "__main__":
    asyncio.run(generate_speech())
