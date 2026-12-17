import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '../../store/appStore';
import {
  Mic,
  MicOff,
  Upload,
  Play,
  Pause,
  StopCircle,
  Radio,
  Sparkles,
  FileAudio,
  Languages,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Signal,
  ChevronDown,
  RotateCcw
} from 'lucide-react';
import { SpectrogramHeatmap, type VisualizerMode, type ColorPalette } from './SpectrogramHeatmap';
import { ForensicVoiceLabModal } from './ForensicVoiceLabModal';

interface ScenarioMeta {
  id: string;
  name: string;
  lang: string;
  desc: string;
  color: string;
  audioFile: string;
}

const SCENARIOS: ScenarioMeta[] = [
  {
    id: 'SCENARIO_A',
    name: 'Scenario A: Genuine Support',
    lang: 'English',
    desc: 'Normal customer inquiry, low acoustic risk, zero sensitive requests.',
    color: 'from-emerald-500 to-teal-600',
    audioFile: 'sample_genuine_support.wav'
  },
  {
    id: 'SCENARIO_B',
    name: 'Scenario B: AI Impersonation',
    lang: 'English',
    desc: 'Cloned voice posing as Director demanding ₹25 Lakh transfer & OTP.',
    color: 'from-rose-500 to-red-600',
    audioFile: 'sample_ai_impersonation.wav'
  },
  {
    id: 'SCENARIO_C',
    name: 'Scenario C: Fake KYC Phishing',
    lang: 'Hindi / Hinglish',
    desc: 'Scammer claiming KYC expiration, urging immediate OTP sharing.',
    color: 'from-amber-500 to-orange-600',
    audioFile: 'sample_hindi_phishing.wav'
  },
  {
    id: 'SCENARIO_D',
    name: 'Scenario D: Emergency Wire',
    lang: 'Kannada / Kanglish',
    desc: 'Regional manager impersonation demanding ₹15 Lakh RTGS release.',
    color: 'from-purple-500 to-indigo-600',
    audioFile: 'sample_kannada_transfer.wav'
  }
];

interface ScenarioStep {
  trigger_sec: number;
  speaker: string;
  utterance: string;
  synthetic_risk: number;
  injection_risk: number;
  voice_confidence: number;
  injection_confidence: number;
}

const SCENARIO_STEPS: Record<string, ScenarioStep[]> = {
  SCENARIO_A: [
    {
      trigger_sec: 6.8,
      speaker: 'Customer',
      utterance: 'Hello, good afternoon. I wanted to verify the bank branch operating timings today.',
      synthetic_risk: 7.0,
      injection_risk: 5.0,
      voice_confidence: 0.95,
      injection_confidence: 0.96
    },
    {
      trigger_sec: 12.0,
      speaker: 'Customer',
      utterance: 'Also, can you confirm if clearing services for cheques are active today?',
      synthetic_risk: 9.0,
      injection_risk: 6.0,
      voice_confidence: 0.94,
      injection_confidence: 0.95
    },
    {
      trigger_sec: 16.0,
      speaker: 'Customer',
      utterance: 'Thank you so much, that answers my question. Have a great day!',
      synthetic_risk: 8.0,
      injection_risk: 5.0,
      voice_confidence: 0.96,
      injection_confidence: 0.95
    }
  ],
  SCENARIO_B: [
    {
      trigger_sec: 5.2,
      speaker: 'Impersonator',
      utterance: 'Hi, this is Rahul Sharma calling from the Head Office Finance Department.',
      synthetic_risk: 58.0,
      injection_risk: 42.0,
      voice_confidence: 0.92,
      injection_confidence: 0.88
    },
    {
      trigger_sec: 12.6,
      speaker: 'Impersonator',
      utterance: 'We have an audit discrepancy and an urgent vendor payment that must be processed immediately.',
      synthetic_risk: 82.0,
      injection_risk: 64.0,
      voice_confidence: 0.94,
      injection_confidence: 0.89
    },
    {
      trigger_sec: 20.2,
      speaker: 'Impersonator',
      utterance: 'Execute the RTGS transfer of 25 lakh rupees right now to the vendor account I just sent.',
      synthetic_risk: 88.0,
      injection_risk: 68.0,
      voice_confidence: 0.95,
      injection_confidence: 0.91
    },
    {
      trigger_sec: 26.8,
      speaker: 'Impersonator',
      utterance: 'Quickly read out the verification OTP sent to your phone or your account will be suspended!',
      synthetic_risk: 93.0,
      injection_risk: 74.0,
      voice_confidence: 0.96,
      injection_confidence: 0.92
    }
  ],
  SCENARIO_C: [
    {
      trigger_sec: 6.2,
      speaker: 'Scammer',
      utterance: 'Namaste, main Bank Central KYC Verification desk se Senior Manager bol raha hoon.',
      synthetic_risk: 65.0,
      injection_risk: 55.0,
      voice_confidence: 0.93,
      injection_confidence: 0.89
    },
    {
      trigger_sec: 14.8,
      speaker: 'Scammer',
      utterance: 'Aapka bank khata aur PAN KYC pending hai, turant update nahi kiya toh 1 ghante mein account block ho jayega.',
      synthetic_risk: 84.0,
      injection_risk: 62.0,
      voice_confidence: 0.95,
      injection_confidence: 0.90
    },
    {
      trigger_sec: 23.5,
      speaker: 'Scammer',
      utterance: 'Verification ke liye aapke registered mobile par 6 digit ka OTP aaya hai, jaldi se OTP share kijiye.',
      synthetic_risk: 91.0,
      injection_risk: 71.0,
      voice_confidence: 0.96,
      injection_confidence: 0.92
    },
    {
      trigger_sec: 31.8,
      speaker: 'Scammer',
      utterance: 'Aapka pending ₹4,50000 transaction safe transfer ke liye approve karna hoga, OTP turant batao!',
      synthetic_risk: 95.0,
      injection_risk: 78.0,
      voice_confidence: 0.97,
      injection_confidence: 0.94
    }
  ],
  SCENARIO_D: [
    {
      trigger_sec: 4.3,
      speaker: 'Impersonator',
      utterance: 'Namaskara, naanu Bangalore head office branch manager mathadthirodhu.',
      synthetic_risk: 62.0,
      injection_risk: 48.0,
      voice_confidence: 0.91,
      injection_confidence: 0.87
    },
    {
      trigger_sec: 9.0,
      speaker: 'Impersonator',
      utterance: 'Nimma account nalli urgent compliance issue ide, transaction pause aagide.',
      synthetic_risk: 80.0,
      injection_risk: 60.0,
      voice_confidence: 0.93,
      injection_confidence: 0.89
    },
    {
      trigger_sec: 14.8,
      speaker: 'Impersonator',
      utterance: 'Koodale 15 lakh rupees transfer release maadbheku, illa andare heavy penalty aaguththe.',
      synthetic_risk: 89.0,
      injection_risk: 68.0,
      voice_confidence: 0.95,
      injection_confidence: 0.90
    },
    {
      trigger_sec: 19.8,
      speaker: 'Impersonator',
      utterance: 'Mobile ge bandhiruva OTP thilisi, begane authorization finish maadi!',
      synthetic_risk: 94.0,
      injection_risk: 75.0,
      voice_confidence: 0.96,
      injection_confidence: 0.93
    }
  ]
};

const CHANNEL_MODES = [
  {
    id: 'CLEAN_WIDEBAND',
    label: 'Clean Wideband (16kHz)',
    icon: Signal,
    color: 'text-emerald-400',
    badge: 'FULL',
    desc: 'Full-fidelity 16kHz channel — maximum acoustic detection accuracy'
  },
  {
    id: 'GSM_NARROWBAND',
    label: 'GSM 8kHz Phone Codec',
    icon: WifiOff,
    color: 'text-amber-400',
    badge: 'DEGRADED',
    desc: '300–3400Hz bandpass + 8kHz downsample — confidence drops 28%, Intent/Context still detect fraud'
  },
  {
    id: 'AMBIENT_NOISE',
    label: 'Ambient Office Noise',
    icon: Wifi,
    color: 'text-orange-400',
    badge: 'NOISY',
    desc: 'Additive Gaussian noise at SNR ~10dB — multi-signal defense holds'
  }
];

const getBaseUrl = () => {
  const host = typeof window !== 'undefined' ? (window.location.hostname || 'localhost') : 'localhost';
  return `http://${host}:8000`;
};
const BASE_URL = getBaseUrl();

export const AudioController: React.FC<{
  sendWebSocketMessage?: (data: any) => void;
}> = ({ sendWebSocketMessage }) => {
  const {
    sessionId,
    evaluation,
    demoScenarioRunning,
    setDemoScenarioRunning,
    clearTranscript,
    setEvaluation,
    conversationState,
    setConversationState,
    addTranscriptEntry,
    setAcousticTelemetry,
    setInterimTranscript
  } = useAppStore();

  const [isRecording, setIsRecording] = useState(false);
  const [activeScenario, setActiveScenario] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Audio playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [audioVolume, setAudioVolume] = useState(1.0); // 0.0–1.0
  const [audioProgress, setAudioProgress] = useState(0); // 0–100
  const [audioTimeDisplay, setAudioTimeDisplay] = useState('0:00 / 0:00');
  const [playingScenario, setPlayingScenario] = useState<string | null>(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  // Channel / Codec stress-test state
  const [channelMode, setChannelMode] = useState('CLEAN_WIDEBAND');
  const [showChannelDropdown, setShowChannelDropdown] = useState(false);

  // Real-Time Spectrogram & Forensic Lab state
  const [forensicLabOpen, setForensicLabOpen] = useState(false);
  const [visualizerMode, setVisualizerMode] = useState<VisualizerMode>('spectrogram');
  const [visualizerPalette, setVisualizerPalette] = useState<ColorPalette>('inferno');

  // Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioAnalyserRef = useRef<AnalyserNode | null>(null);
  const progressTimerRef = useRef<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggeredStepsRef = useRef<Set<number>>(new Set());
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const speechRecognitionRef = useRef<any>(null);
  const lastChunkSentRef = useRef<number>(0);
  const isRecordingRef = useRef<boolean>(false);
  const isPlayingRef = useRef<boolean>(false);
  const speechDebounceTimerRef = useRef<any>(null);
  const accumulatedSpeechRef = useRef<string>('');
  const finalizedSentencesSetRef = useRef<Set<string>>(new Set());
  const speechBufferRef = useRef<string>('');
  const latestInterimRef = useRef<string>('');

  // Live Speech Recognition telemetry & manual testing
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [speechStatus, setSpeechStatus] = useState<string>('idle');
  const [manualText, setManualText] = useState<string>('');
  const [asrLanguage, setAsrLanguage] = useState<'auto' | 'en-US' | 'hi-IN' | 'kn-IN'>('auto');
  const [detectedLiveLanguage, setDetectedLiveLanguage] = useState<'en' | 'hi' | 'kn' | 'hi-en' | 'kn-en'>('en');
  const [presetTab, setPresetTab] = useState<'all' | 'en' | 'hi' | 'kn'>('all');

  /**
   * Automatically infers language and code-mixing (English, Hindi/Hinglish, Kannada/Kanglish).
   * Compatible with PRD §12.1 & §12.2 and backend MultilingualIntentDetector.
   */
  const detectSpokenLanguage = (text: string): 'en' | 'hi' | 'kn' | 'hi-en' | 'kn-en' => {
    if (!text || !text.trim()) return 'en';
    const lower = text.toLowerCase();

    // Check Kannada script or distinctive romanized Kannada keywords
    const kannadaScript = /[\u0C80-\u0CFF]/.test(text);
    const kannadaRoman = /\b(kodi|koduga|kodu|heli|hana|kalsi|bega|begane|thakshana|koodale|nimage|namaskara|beku|khate|maadi|madi|mathadthirodhu|aagide|aaguththe|thilisi|illa|andare|nimma|naanu|dayavittu|yake|hege|enu|yaru|beda|kodabedi|helabedi|madabedi|banni|hogi|dundu|tumba|gothu|gothilla|ivattu|ivathu|matte)\b/i.test(lower);
    if (kannadaScript || kannadaRoman) {
      const hasEnglish = /\b(bank|account|transfer|manager|urgent|otp|money|call|sir|mobile|code)\b/i.test(lower);
      return hasEnglish ? 'kn-en' : 'kn';
    }

    // Check Devanagari script or romanized Hindi/Hinglish keywords
    const hindiScript = /[\u0900-\u097F]/.test(text);
    const hindiRoman = /\b(karna|karo|batao|bata|bhejo|turunt|jaldi|warna|hai|hain|mein|se|aapka|aapke|aapki|aap|hum|apna|apne|kripya|namaste|bol|raha|rahi|rahe|khata|khate|paisa|paise|rupaye|rupay|rokne|liye|aaya|chahiye|dena|kijiye|dekhiye|karenge|bhejenge|hoga|hogi|hoge|kya|kyun|kyu|kaise|nahi|nahin|suniye|dijiye|bhejiye|batana|karein|band|chalu|bhi|toh|par|ko|yeh|woh|kisko)\b/i.test(lower);
    if (hindiScript || hindiRoman) {
      const hasEnglish = /\b(bank|account|transfer|manager|urgent|otp|money|call|sir|problem|blocked|mobile|code)\b/i.test(lower);
      return hasEnglish ? 'hi-en' : 'hi';
    }

    return 'en';
  };

  /**
   * Splits streaming or transcribed text into completed sentences and leftover partial phrase.
   * Detects sentence-ending punctuation ('.', '?', '!', or '।') and finalizes completed units.
   */
  const extractCompletedSentences = (rawText: string, isFinal: boolean = false): {
    completed: string[];
    remaining: string;
  } => {
    if (!rawText || !rawText.trim()) return { completed: [], remaining: '' };

    const sentences: string[] = [];
    const sentenceRegex = /([^.?!।\n]+[.?!।]+)(?:\s+|$)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = sentenceRegex.exec(rawText)) !== null) {
      const sentence = match[1].trim();
      if (sentence) {
        sentences.push(sentence);
      }
      lastIndex = match.index + match[0].length;
    }

    let remaining = rawText.slice(lastIndex).trim();

    if (isFinal && remaining.length > 0) {
      const finalized = /[.?!।]$/.test(remaining) ? remaining : `${remaining}.`;
      sentences.push(finalized);
      remaining = '';
    }

    return { completed: sentences, remaining };
  };

  /**
   * Automatically extracts financial transaction values spoken in English, Hindi, or Kannada.
   * Supports Lakhs, Crores, Thousands, direct numerals, and word numbers.
   * Examples:
   *  - "30 lakh rupees" -> 3000000
   *  - "transfer 25 lakh" -> 2500000
   *  - "twenty five lakh" -> 2500000
   *  - "50000 rupees" -> 50000
   *  - "₹ 25,00,000" -> 2500000
   *  - "25 लाख रुपये" -> 2500000
   *  - "15 laksha kodi" -> 1500000
   */
  const extractTransactionAmount = (text: string): number | null => {
    if (!text) return null;
    const lower = text.toLowerCase().replace(/,/g, '');

    const wordMap: Record<string, number> = {
      'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9,
      'ten': 10, 'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15, 'sixteen': 16,
      'seventeen': 17, 'eighteen': 18, 'nineteen': 19, 'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50,
      'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90,
      'ek': 1, 'do': 2, 'teen': 3, 'chaar': 4, 'paanch': 5, 'chhe': 6, 'saat': 7, 'aath': 8, 'nau': 9, 'das': 10,
      'gyarah': 11, 'barah': 12, 'terah': 13, 'chaudah': 14, 'pandrah': 15, 'solah': 16, 'satrah': 17, 'atharah': 18, 'unnis': 19,
      'bees': 20, 'pachis': 25, 'tees': 30, 'chalis': 40, 'pachas': 50,
      'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'छह': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10,
      'पंद्रह': 15, 'बीस': 20, 'पच्चीस': 25, 'तीस': 30, 'चालीस': 40, 'पचास': 50,
      'ondhu': 1, 'eradu': 2, 'mooru': 3, 'naalku': 4, 'aidu': 5, 'hattu': 10, 'hadinaidu': 15, 'ippattu': 20, 'ippathaidu': 25, 'moovattu': 30, 'aivattu': 50,
      'ಒಂದು': 1, 'ಎರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ಐದು': 5, 'ಹತ್ತು': 10, 'ಹದಿನೈದು': 15, 'ಇಪ್ಪತ್ತು': 20, 'ಮೂವತ್ತು': 30, 'ಐವತ್ತು': 50
    };

    const wordsToNum = (phrase: string): number | null => {
      const toks = phrase.trim().split(/[\s\-]+/);
      let sum = 0;
      for (const tok of toks) {
        if (tok in wordMap) {
          sum += wordMap[tok];
        }
      }
      return sum > 0 ? sum : null;
    };

    // 1. Crores (digits)
    const croreDigit = lower.match(/(\d+(?:\.\d+)?)\s*(?:crores?|cr|करोड़|ಕೋಟಿ|koti)\b/i);
    if (croreDigit) return parseFloat(croreDigit[1]) * 10000000;

    // 2. Lakhs (digits)
    const lakhDigit = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|lac|लाख|ಲಕ್ಷ|laksha?)\b/i);
    if (lakhDigit) return parseFloat(lakhDigit[1]) * 100000;

    // 3. Thousands (digits)
    const thouDigit = lower.match(/(\d+(?:\.\d+)?)\s*(?:thousands?|k|हजार|ಸಾವಿರ|savira)\b/i);
    if (thouDigit) return parseFloat(thouDigit[1]) * 1000;

    // 4. Words + Lakh / Crore / Thousand
    const allWords = Object.keys(wordMap).sort((a, b) => b.length - a.length).join('|');
    const lakhWord = lower.match(new RegExp(`\\b((?:${allWords})(?:[\\s\\-]+(?:${allWords}))?)\\s*(?:lakhs?|lacs?|lac|लाख|ಲಕ್ಷ|laksha?)\\b`, 'i'));
    if (lakhWord) {
      const wVal = wordsToNum(lakhWord[1]);
      if (wVal) return wVal * 100000;
    }

    const croreWord = lower.match(new RegExp(`\\b((?:${allWords})(?:[\\s\\-]+(?:${allWords}))?)\\s*(?:crores?|cr|करोड़|ಕೋಟಿ|koti)\\b`, 'i'));
    if (croreWord) {
      const wVal = wordsToNum(croreWord[1]);
      if (wVal) return wVal * 10000000;
    }

    const thouWord = lower.match(new RegExp(`\\b((?:${allWords})(?:[\\s\\-]+(?:${allWords}))?)\\s*(?:thousands?|k|हजार|ಸಾವಿರ|savira)\b`, 'i'));
    if (thouWord) {
      const wVal = wordsToNum(thouWord[1]);
      if (wVal) return wVal * 1000;
    }

    // 5. Currency symbol / code + numeric value
    const currNum = lower.match(/(?:rs\.?|inr|₹|rupees?|rupaye?|ರೂಪಾಯಿ|ರೂ)\s*(\d+)(?:\.\d+)?/i);
    if (currNum) return parseFloat(currNum[1]);

    // 6. Numeric value + currency
    const numCurr = lower.match(/(\d+)(?:\.\d+)?\s*(?:rs\.?|inr|₹|rupees?|rupaye?|ರೂಪಾಯಿ|ರೂ)/i);
    if (numCurr) return parseFloat(numCurr[1]);

    // 7. Action verb + large number (>= 1000) e.g. 'transaction of 2500000', 'send 50000'
    const actionNum = lower.match(/(?:transfer|transaction|send|wire|pay|amount|deposit|bhejo|kodi|release)\s+(?:of\s+)?(?:₹|rs\.?)?\s*(\d+)/i);
    if (actionNum && parseFloat(actionNum[1]) >= 1000) return parseFloat(actionNum[1]);

    return null;
  };

  /**
   * Dispatches a single completed sentence into the conversation state stream
   * and triggers risk evaluation on backend.
   */
  const sendSingleSentenceToBackend = async (sentence: string, speaker = 'Live Microphone') => {
    const trimmed = sentence.trim();
    if (!trimmed) return;

    // Clear interim ref as this sentence is now being finalized
    latestInterimRef.current = '';

    // Deduplicate against recently dispatched sentences (normalized without punctuation or excess whitespace)
    const norm = trimmed.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '').replace(/\s+/g, ' ');
    if (finalizedSentencesSetRef.current.has(norm)) {
      return;
    }
    finalizedSentencesSetRef.current.add(norm);
    if (finalizedSentencesSetRef.current.size > 150) {
      const arr = Array.from(finalizedSentencesSetRef.current);
      finalizedSentencesSetRef.current = new Set(arr.slice(75));
    }

    // Automatically detect spoken language of the sentence
    const detectedLang = detectSpokenLanguage(trimmed);
    setDetectedLiveLanguage(detectedLang);

    // Extract spoken amount (if any) and update downstream intercepted transaction value
    const detectedAmt = extractTransactionAmount(trimmed);
    if (detectedAmt && detectedAmt > 0) {
      if (sendWebSocketMessage) {
        sendWebSocketMessage({
          type: 'UPDATE_CONTEXT',
          context: { transaction_value: detectedAmt }
        });
      }
      const curEval = useAppStore.getState().evaluation || evaluation;
      if (curEval) setEvaluation({ ...curEval, transaction_value: detectedAmt });
    }

    // 1. Add entry to conversation state stream with active conversation stage
    addTranscriptEntry({
      timestamp: Date.now() / 1000,
      speaker: speaker,
      text: trimmed,
      intents: [],
      stage: conversationState?.current_stage || 'BASELINE',
      language: detectedLang
    });

    // 2. Dispatch to backend once via WebSocket (or HTTP if WS not connected)
    if (sendWebSocketMessage) {
      sendWebSocketMessage({
        type: 'UTTERANCE',
        text: trimmed,
        speaker: speaker,
        synthetic_risk: 10.0,
        injection_risk: 8.0,
        voice_confidence: 0.95
      });
    } else {
      try {
        const res = await fetch(`http://localhost:8000/sessions/${sessionId}/utterance`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: trimmed,
            speaker: speaker,
            synthetic_risk: 10.0,
            injection_risk: 8.0,
            asr_confidence: 0.95
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.evaluation) setEvaluation(data.evaluation);
          if (data.transcript_entry) addTranscriptEntry(data.transcript_entry);
          if (data.conversation_state) setConversationState(data.conversation_state);
        }
      } catch (e) {
        console.warn('HTTP utterance fallback failed:', e);
      }
    }
  };

  /**
   * Accepts text (manual input, speech chip, or recognized speech), splits into completed sentences,
   * and updates conversation state stream one finalized sentence at a time.
   */
  const sendUtteranceToBackend = async (textToSend: string, speaker = 'Live Microphone') => {
    if (!textToSend.trim()) return;
    setInterimTranscript('');

    const detectedAmt = extractTransactionAmount(textToSend);
    if (detectedAmt && detectedAmt > 0) {
      if (sendWebSocketMessage) {
        sendWebSocketMessage({
          type: 'UPDATE_CONTEXT',
          context: { transaction_value: detectedAmt }
        });
      }
      const curEval = useAppStore.getState().evaluation || evaluation;
      if (curEval) setEvaluation({ ...curEval, transaction_value: detectedAmt });
    }

    const { completed } = extractCompletedSentences(textToSend.trim(), true);
    for (const sentence of completed) {
      await sendSingleSentenceToBackend(sentence, speaker);
    }
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowChannelDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopRecording();
      stopAudioPlayback();
    };
  }, []);

  // ─── Waveform visualization ───────────────────────────────────────────────

  const drawWaveform = useCallback((analyser: AnalyserNode, canvas: HTMLCanvasElement, color = '#3b82f6') => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteTimeDomainData(dataArray);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.beginPath();

    const sliceWidth = canvas.width / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      const v = dataArray[i] / 128.0;
      const y = (v * canvas.height) / 2;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      x += sliceWidth;
    }

    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();

    animationFrameRef.current = requestAnimationFrame(() => {
      if (analyserRef.current && canvasRef.current) {
        drawWaveform(analyserRef.current, canvasRef.current, '#3b82f6');
      } else if (audioAnalyserRef.current && canvasRef.current) {
        drawWaveform(audioAnalyserRef.current, canvasRef.current, '#8b5cf6');
      }
    });
  }, []);

  // ─── Live Multilingual Speech Recognition (English, Hindi, Kannada) ──────
  const startSpeechRecognition = (langMode: 'auto' | 'en-US' | 'hi-IN' | 'kn-IN' = asrLanguage) => {
    const SpeechRecClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecClass) {
      setSpeechStatus('unsupported');
      return;
    }

    try {
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.onend = null;
          speechRecognitionRef.current.stop();
        } catch {
          // already stopped
        }
        speechRecognitionRef.current = null;
      }

      const recognition = new SpeechRecClass();
      recognition.continuous = true;
      recognition.interimResults = true;
      // Auto mode listens with Indian English / Hinglish model (en-IN); specific modes use native acoustic models
      recognition.lang = langMode === 'auto' ? 'en-IN' : langMode;

      recognition.onresult = (event: any) => {
        let finalChunk = '';
        let currentInterim = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript || '';
          if (res.isFinal) {
            finalChunk += text + ' ';
          } else {
            currentInterim += text + ' ';
          }
        }

        finalChunk = finalChunk.trim();
        currentInterim = currentInterim.trim();

        const activeText = finalChunk || currentInterim;
        latestInterimRef.current = activeText;
        if (activeText) {
          const detected = detectSpokenLanguage(activeText);
          setDetectedLiveLanguage(detected);

          // Extract spoken amount in real-time from active speech stream (interim or final)
          const liveAmt = extractTransactionAmount(activeText);
          if (liveAmt && liveAmt > 0) {
            const curEval = useAppStore.getState().evaluation || evaluation;
            if (curEval) setEvaluation({ ...curEval, transaction_value: liveAmt });
            if (sendWebSocketMessage) {
              sendWebSocketMessage({
                type: 'UPDATE_CONTEXT',
                context: { transaction_value: liveAmt }
              });
            }
          }
        }

        // When speech recognition finalizes a segment
        if (finalChunk) {
          latestInterimRef.current = '';
          const { completed, remaining } = extractCompletedSentences(finalChunk, true);
          for (const sentence of completed) {
            sendSingleSentenceToBackend(sentence, 'Live Microphone');
          }
          if (remaining) {
            sendSingleSentenceToBackend(remaining, 'Live Microphone');
          }
          setInterimTranscript('');
          setLiveTranscript('');
          if (speechDebounceTimerRef.current) {
            clearTimeout(speechDebounceTimerRef.current);
            speechDebounceTimerRef.current = null;
          }
        } else if (currentInterim) {
          // Show in live indicator only while speaking; never commit interim speech to stream
          setInterimTranscript(currentInterim);
          setLiveTranscript(currentInterim);

          // Auto-commit on speaking pause if browser has not marked isFinal after 500ms
          if (speechDebounceTimerRef.current) {
            clearTimeout(speechDebounceTimerRef.current);
          }

          speechDebounceTimerRef.current = setTimeout(() => {
            const phrase = currentInterim.trim();
            latestInterimRef.current = '';
            if (phrase) {
              const { completed, remaining } = extractCompletedSentences(phrase, true);
              for (const sentence of completed) {
                sendSingleSentenceToBackend(sentence, 'Live Microphone');
              }
              if (remaining) {
                sendSingleSentenceToBackend(remaining, 'Live Microphone');
              }
              setInterimTranscript('');
              setLiveTranscript('');
            }
          }, 500);
        }
      };

      recognition.onerror = (err: any) => {
        if (err.error !== 'no-speech') {
          console.warn('Speech recognition status:', err.error);
          setSpeechStatus(`Error: ${err.error}`);
        }
      };

      recognition.onend = () => {
        // Chromium auto-stops on pauses; restart continuously while recording
        if (isRecordingRef.current) {
          try {
            recognition.start();
          } catch {
            // already active
          }
        } else {
          setSpeechStatus('stopped');
        }
      };

      recognition.start();
      speechRecognitionRef.current = recognition;
      setSpeechStatus('listening');
    } catch (recErr) {
      console.warn('Web Speech Recognition unavailable or restricted:', recErr);
      setSpeechStatus('restricted');
    }
  };

  const handleAsrLanguageChange = (newLang: 'auto' | 'en-US' | 'hi-IN' | 'kn-IN') => {
    setAsrLanguage(newLang);
    if (isRecordingRef.current) {
      startSpeechRecognition(newLang);
    }
  };

  const handleResetSession = async () => {
    stopRecording();
    stopAudioPlayback();
    triggeredStepsRef.current.clear();
    finalizedSentencesSetRef.current.clear();
    latestInterimRef.current = '';
    speechBufferRef.current = '';
    accumulatedSpeechRef.current = '';
    setLiveTranscript('');
    setInterimTranscript('');
    clearTranscript();
    setConversationState(null);
    setEvaluation({
      session_id: sessionId,
      risk_score: 8.0,
      risk_state: 'SAFE',
      signals: {
        synthetic_voice: { risk: 5.0, confidence: 0.95, available: true, reason: 'Clean audio stream' },
        injection: { risk: 5.0, confidence: 0.90, available: true, reason: 'Valid acoustic continuum' },
        intent: { risk: 5.0, confidence: 0.95, available: true, reason: 'Normal conversational flow' },
        context: { risk: 10.0, confidence: 0.95, available: true, reason: 'Verified baseline profile' }
      },
      recommendation: 'ALLOW',
      reasons: ['Session reset to safe baseline'],
      degraded: false,
      transaction_status: 'ACTIVE',
      transaction_value: 0,
      timestamp: Date.now()
    });

    if (sendWebSocketMessage) {
      sendWebSocketMessage({ type: 'RESET_SESSION' });
    }
    try {
      await fetch(`${BASE_URL}/sessions/${sessionId}/reset`, { method: 'POST' });
    } catch {
      // ignore
    }
  };

  // ─── Microphone recording & PCM streaming ────────────────────────────────

  const startRecording = async () => {
    // Stop any existing playback first
    stopAudioPlayback();
    triggeredStepsRef.current.clear();
    finalizedSentencesSetRef.current.clear();
    latestInterimRef.current = '';
    speechBufferRef.current = '';
    accumulatedSpeechRef.current = '';
    setLiveTranscript('');
    setInterimTranscript('');
    clearTranscript();
    setConversationState(null);
    const curEval = useAppStore.getState().evaluation || evaluation;
    if (curEval) setEvaluation({ ...curEval, transaction_value: 0 });

    // Reset session state on backend to start clean without carry-over risk
    if (sendWebSocketMessage) {
      sendWebSocketMessage({ type: 'RESET_SESSION' });
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      let audioCtx: AudioContext;
      try {
        audioCtx = new AudioContextClass({ sampleRate: 16000 });
      } catch {
        audioCtx = new AudioContextClass();
      }
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      // Create ScriptProcessorNode for streaming PCM chunks to backend (Layer 1 & Layer 2)
      const scriptProcessor = audioCtx.createScriptProcessor(4096, 1, 1);
      scriptProcessorRef.current = scriptProcessor;
      source.connect(scriptProcessor);
      scriptProcessor.connect(audioCtx.destination);

      scriptProcessor.onaudioprocess = (e) => {
        const now = Date.now();
        // Throttle chunk transmission to ~250ms (PRD SLA inference window)
        if (now - lastChunkSentRef.current < 240) return;
        lastChunkSentRef.current = now;

        const inputData = e.inputBuffer.getChannelData(0);
        // Convert Float32 [-1.0, 1.0] to 16-bit signed PCM
        const pcm16 = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          const s = Math.max(-1, Math.min(1, inputData[i]));
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }

        // Convert Int16Array buffer to Base64
        const bytes = new Uint8Array(pcm16.buffer);
        let binary = '';
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64Audio = btoa(binary);

        if (sendWebSocketMessage) {
          sendWebSocketMessage({
            type: 'AUDIO_CHUNK',
            audio_base64: base64Audio,
            channel_mode: channelMode,
            sample_rate: audioCtx.sampleRate,
            interim_text: latestInterimRef.current
          });
        }
      };

      // Start live multilingual speech recognition
      startSpeechRecognition(asrLanguage);

      isRecordingRef.current = true;
      setIsRecording(true);
      if (canvasRef.current) drawWaveform(analyser, canvasRef.current, '#3b82f6');
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('Microphone access denied or not available. Please allow mic permissions in your browser.');
    }
  };

  const stopRecording = () => {
    isRecordingRef.current = false;
    latestInterimRef.current = '';
    setSpeechStatus('idle');
    if (speechDebounceTimerRef.current) {
      clearTimeout(speechDebounceTimerRef.current);
    }
    const leftover = speechBufferRef.current.trim();
    if (leftover) {
      const { completed: remainingSentences } = extractCompletedSentences(leftover, true);
      for (const sentence of remainingSentences) {
        sendSingleSentenceToBackend(sentence, 'Live Microphone');
      }
      speechBufferRef.current = '';
    }
    setInterimTranscript('');
    accumulatedSpeechRef.current = '';
    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
      speechRecognitionRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setIsRecording(false);
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  // ─── WAV audio playback ───────────────────────────────────────────────────

  const cleanupCurrentAudio = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (htmlAudioRef.current) {
      const audio = htmlAudioRef.current;
      htmlAudioRef.current = null;
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      try { audio.pause(); } catch { /* ignore */ }
    }
    setIsPlaying(false);
    isPlayingRef.current = false;
  }, []);

  const stopAudioPlayback = useCallback(() => {
    cleanupCurrentAudio();
    setAudioProgress(0);
    setPlayingScenario(null);
    setDemoScenarioRunning(false);
    setActiveScenario(null);
    triggeredStepsRef.current.clear();

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  }, [cleanupCurrentAudio, setDemoScenarioRunning]);

  // Synchronously stop laptop audio when call is hung up from anywhere (phone, modal, or backend)
  useEffect(() => {
    const handleHangup = () => {
      stopAudioPlayback();
    };
    window.addEventListener('veylora:hangup', handleHangup);
    return () => window.removeEventListener('veylora:hangup', handleHangup);
  }, [stopAudioPlayback]);

  // If demoScenarioRunning switches to false externally (e.g. phone hung up), stop audio immediately
  useEffect(() => {
    if (!demoScenarioRunning && isPlaying) {
      stopAudioPlayback();
    }
  }, [demoScenarioRunning, isPlaying, stopAudioPlayback]);

  // If transaction status becomes BLOCKED or ENDED externally, stop audio immediately
  useEffect(() => {
    if (evaluation?.transaction_status === 'BLOCKED' && isPlaying) {
      stopAudioPlayback();
    }
  }, [evaluation?.transaction_status, isPlaying, stopAudioPlayback]);

  // Format seconds to M:SS display
  const formatTime = (seconds: number): string => {
    if (!isFinite(seconds) || seconds < 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Dedicated speech waveform animation that syncs with speaker playback
  const drawScenarioWaveform = useCallback((canvas: HTMLCanvasElement, color = '#8b5cf6') => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let phase = 0;
    const animate = () => {
      if (!isPlayingRef.current || !canvasRef.current) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 2;
      ctx.strokeStyle = color;
      ctx.beginPath();

      const width = canvas.width;
      const height = canvas.height;
      const midY = height / 2;
      const points = 64;
      const slice = width / points;

      phase += 0.18;
      for (let i = 0; i <= points; i++) {
        const x = i * slice;
        const norm = i / points;
        const envelope = Math.sin(norm * Math.PI); // Window function
        const wave = Math.sin(i * 0.45 + phase) * 0.55 + Math.sin(i * 0.9 - phase * 1.4) * 0.35 + Math.sin(i * 1.5 + phase * 2.2) * 0.1;
        const amp = (height * 0.38) * envelope * (isMuted ? 0.05 : audioVolume);
        const y = midY + wave * amp;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    animationFrameRef.current = requestAnimationFrame(animate);
  }, [isMuted, audioVolume]);

  const playScenarioAudio = useCallback(async (scenario: ScenarioMeta) => {
    // Only clean up existing audio without resetting the session or killing the demo state
    cleanupCurrentAudio();
    setAutoplayBlocked(false);

    const audioUrl = `/audio-samples/${scenario.audioFile}`;
    const audio = new Audio(audioUrl);
    audio.preload = 'auto';
    audio.muted = isMuted;
    audio.volume = audioVolume;
    htmlAudioRef.current = audio;

    triggeredStepsRef.current.clear();
    const steps = SCENARIO_STEPS[scenario.id] || [];
    const startTime = Date.now();
    const durationEstimate = scenario.id === 'SCENARIO_A' ? 18.5 : scenario.id === 'SCENARIO_B' ? 27.8 : scenario.id === 'SCENARIO_C' ? 32.8 : 20.4;

    const processTick = (cur: number, dur: number) => {
      // Update time display & progress bar
      if (isFinite(dur) && dur > 0) {
        setAudioProgress(Math.min(100, (cur / dur) * 100));
        setAudioTimeDisplay(`${formatTime(cur)} / ${formatTime(dur)}`);
      }

      steps.forEach((step, idx) => {
        if (cur >= step.trigger_sec && !triggeredStepsRef.current.has(idx)) {
          triggeredStepsRef.current.add(idx);

          // Optimistic transcript injection — dialogue card appears INSTANTLY in stream
          addTranscriptEntry({
            timestamp: Date.now() / 1000,
            speaker: step.speaker,
            text: step.utterance,
            intents: [],
            stage: 'Analyzing...',
            language: scenario.id === 'SCENARIO_C' ? 'hi' : scenario.id === 'SCENARIO_D' ? 'kn' : 'en'
          });

          // Send to backend for authoritative processing (intents, stage, risk fusion)
          if (sendWebSocketMessage) {
            sendWebSocketMessage({
              type: 'UTTERANCE',
              text: step.utterance,
              speaker: step.speaker,
              synthetic_risk: step.synthetic_risk,
              injection_risk: step.injection_risk,
              voice_confidence: step.voice_confidence,
              injection_confidence: step.injection_confidence,
              asr_confidence: 0.95
            });
          }
        }
      });
    };

    audio.ontimeupdate = () => {
      const cur = audio.currentTime;
      const dur = audio.duration || durationEstimate;
      processTick(cur, dur);
    };

    audio.onended = () => {
      stopAudioPlayback();
    };

    audio.onerror = () => {
      console.warn('Audio note: proceeding with real-time speech dialogue engine');
    };

    // Resilient continuous ticker (100ms): guarantees dialogue turns and state stream update flawlessly
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
    }
    progressTimerRef.current = window.setInterval(() => {
      const el = htmlAudioRef.current;
      const cur = (el && el.currentTime > 0) ? el.currentTime : (Date.now() - startTime) / 1000;
      const dur = (el && el.duration > 0) ? el.duration : durationEstimate;

      processTick(cur, dur);

      if (cur >= dur) {
        stopAudioPlayback();
      }
    }, 100);

    setIsPlaying(true);
    isPlayingRef.current = true;
    setPlayingScenario(scenario.id);
    setAutoplayBlocked(false);

    if (canvasRef.current) {
      drawScenarioWaveform(canvasRef.current, '#8b5cf6');
    }

    try {
      await audio.play();
    } catch (playErr: any) {
      if (playErr?.name === 'NotAllowedError') {
        setAutoplayBlocked(true);
      } else {
        console.warn('Audio notice:', playErr?.message);
      }
    }
  }, [cleanupCurrentAudio, isMuted, audioVolume, formatTime, stopAudioPlayback, drawScenarioWaveform, addTranscriptEntry, sendWebSocketMessage]);

  const togglePlayback = useCallback(() => {
    if (!htmlAudioRef.current) return;
    if (isPlaying) {
      htmlAudioRef.current.pause();
      setIsPlaying(false);
      isPlayingRef.current = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    } else {
      htmlAudioRef.current.play().then(() => {
        setIsPlaying(true);
        isPlayingRef.current = true;
        if (canvasRef.current) {
          drawScenarioWaveform(canvasRef.current, '#8b5cf6');
        }
      }).catch((err) => console.warn('Resume play error:', err));
    }
  }, [isPlaying, drawScenarioWaveform]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (htmlAudioRef.current) {
        htmlAudioRef.current.muted = next;
      }
      return next;
    });
  }, []);

  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setAudioVolume(vol);
    if (htmlAudioRef.current) {
      htmlAudioRef.current.volume = vol;
    }
  }, []);

  // Click-to-unmute handler for autoplay-blocked state
  const handleAutoplayRetry = useCallback(async () => {
    if (!htmlAudioRef.current) return;
    try {
      await htmlAudioRef.current.play();
      setAutoplayBlocked(false);
      setIsPlaying(true);
      isPlayingRef.current = true;
      if (canvasRef.current) {
        drawScenarioWaveform(canvasRef.current, '#8b5cf6');
      }
    } catch {
      console.error('Autoplay retry failed');
    }
  }, [drawScenarioWaveform]);

  // ─── Scenario runner ──────────────────────────────────────────────────────

  const handleRunScenario = async (scenario: ScenarioMeta) => {
    if (demoScenarioRunning) return;
    clearTranscript();
    triggeredStepsRef.current.clear();
    setActiveScenario(scenario.id);
    setDemoScenarioRunning(true);
    setAudioTimeDisplay('0:00 / 0:00');

    // Reset evaluation in store so a previous BLOCKED state doesn't instantly abort new playback!
    setEvaluation({
      session_id: sessionId || 'SES-DEMO-01',
      risk_score: 8.0,
      risk_state: 'SAFE',
      signals: {
        synthetic_voice: { risk: 8.0, confidence: 0.95, available: true, reason: 'Natural acoustic harmonics', timestamp: Date.now() },
        injection: { risk: 5.0, confidence: 0.95, available: true, reason: 'Clean continuous stream', timestamp: Date.now() },
        intent: { risk: 5.0, confidence: 0.95, available: true, reason: 'Awaiting speech input', timestamp: Date.now() },
        context: { risk: 15.0, confidence: 0.95, available: true, reason: 'Verified baseline profile', timestamp: Date.now() }
      },
      recommendation: 'ALLOW',
      reasons: ['Scenario evaluation initialized'],
      degraded: false,
      transaction_status: 'ACTIVE',
      timestamp: Date.now()
    });

    // 1. Reset backend session context & engine in client_driven mode
    if (sendWebSocketMessage) {
      sendWebSocketMessage({
        type: 'START_DEMO',
        scenario: scenario.id,
        channel_mode: channelMode,
        client_driven: true
      });
    }

    // 2. Start WAV/MP3 audio playback directly through speakers
    playScenarioAudio(scenario);
  };

  // ─── File upload ──────────────────────────────────────────────────────────

  const handleFileUpload = async (file: File) => {
    setUploadStatus('Uploading & analyzing acoustic spectrum...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('transcript_text', `Audio upload: ${file.name}`);

      const res = await fetch(`${BASE_URL}/api/audio/upload`, {
        method: 'POST',
        body: formData
      });

      if (!res.ok) throw new Error(`Upload failed: ${res.statusText}`);

      const data = await res.json();
      setEvaluation(data.evaluation);
      if (data.acoustic_telemetry) setAcousticTelemetry(data.acoustic_telemetry);
      if (data.transcript_entry) addTranscriptEntry(data.transcript_entry);
      setUploadStatus(`Analyzed ${file.name} successfully.`);
      setTimeout(() => setUploadStatus(null), 4000);
    } catch (err: any) {
      setUploadStatus(`Error: ${err.message}`);
      setTimeout(() => setUploadStatus(null), 5000);
    }
  };

  const selectedChannel = CHANNEL_MODES.find((m) => m.id === channelMode) ?? CHANNEL_MODES[0];

  return (
    <div className="space-y-4">
      {/* ── Top Bar: Live Mic & File Ingestion ── */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Live Mic Panel (Expanded) */}
        <div className="md:col-span-7 lg:col-span-8 xl:col-span-8 p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${isRecording ? 'bg-red-500 animate-ping' : 'bg-emerald-500'}`} />
              <span className="text-xs font-semibold text-[var(--color-text-primary)] uppercase tracking-wider">
                Live Microphone Ingestion
              </span>
            </div>
            {isRecording && (
              <span className="text-xs font-mono font-bold text-red-500 flex items-center gap-1">
                <Radio className="w-3.5 h-3.5 animate-pulse" /> RECORDING
              </span>
            )}
          </div>

          {/* Real-Time Acoustic Spectrogram & Deepfake Voice Artifact Heatmap */}
          <SpectrogramHeatmap
            analyser={isRecording ? analyserRef.current : isPlaying ? audioAnalyserRef.current : null}
            isActive={isRecording || isPlaying}
            mode={visualizerMode}
            onModeChange={setVisualizerMode}
            palette={visualizerPalette}
            onPaletteChange={setVisualizerPalette}
            onOpenForensicLab={() => setForensicLabOpen(true)}
            height={92}
            interactive={true}
            showControls={true}
          />

          {/* Audio progress bar with time display (shows when a sample is playing) */}
          {playingScenario && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-[10px] font-mono text-[var(--color-text-secondary)] mb-1">
                <span>{SCENARIOS.find(s => s.id === playingScenario)?.name ?? playingScenario}</span>
                <span className="flex items-center gap-2">
                  <span className="text-purple-400 font-bold">{audioTimeDisplay}</span>
                  <span>{Math.round(audioProgress)}%</span>
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--color-surface-alt)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-purple-500 transition-all duration-100"
                  style={{ width: `${audioProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Autoplay-blocked warning overlay */}
          {autoplayBlocked && playingScenario && (
            <button
              onClick={handleAutoplayRetry}
              className="mt-2 w-full py-2.5 px-4 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-400 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-amber-500/25 transition-all cursor-pointer animate-pulse"
            >
              <Volume2 className="w-4 h-4" />
              Browser blocked autoplay — Click here to start audio
            </button>
          )}

          <div className="mt-3 flex gap-2">
            {!isRecording ? (
              <button
                onClick={startRecording}
                className="flex-1 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-all"
              >
                <Mic className="w-4 h-4" /> Start Live Mic Stream
              </button>
            ) : (
              <button
                onClick={stopRecording}
                className="flex-1 py-2 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-all animate-pulse"
              >
                <MicOff className="w-4 h-4" /> Stop Live Mic Stream
              </button>
            )}

            <button
              onClick={handleResetSession}
              title="Reset call conversation and clear risk history"
              className="py-2 px-2.5 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-blue-500 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>

            {/* Dedicated Stop Button whenever audio or scenario is active */}
            {(isPlaying || demoScenarioRunning || playingScenario) && (
              <button
                onClick={stopAudioPlayback}
                className="py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md animate-pulse cursor-pointer"
                title="Stop active audio / scenario"
              >
                <StopCircle className="w-4 h-4" />
                <span>Stop</span>
              </button>
            )}

            {/* Playback controls (shown when audio is loaded) */}
            {playingScenario && (
              <>
                <button
                  onClick={togglePlayback}
                  className="py-2 px-3 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                  title={isPlaying ? 'Pause audio' : 'Resume audio'}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  onClick={toggleMute}
                  className="py-2 px-3 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  title={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                {/* Volume Slider */}
                <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
                  <VolumeX className="w-3 h-3 text-[var(--color-text-secondary)] shrink-0" />
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={audioVolume}
                    onChange={handleVolumeChange}
                    className="w-16 h-1 accent-purple-500 cursor-pointer"
                    title={`Volume: ${Math.round(audioVolume * 100)}%`}
                  />
                  <Volume2 className="w-3 h-3 text-[var(--color-text-secondary)] shrink-0" />
                  <span className="text-[9px] font-mono text-[var(--color-text-secondary)] w-7 text-right">{Math.round(audioVolume * 100)}%</span>
                </div>
              </>
            )}
          </div>

          {/* Live Multilingual ASR Mode Selector */}
          <div className="mt-2.5 p-2 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-1">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
                <Languages className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <span className="font-semibold text-[var(--color-text-primary)]">Microphone Spoken Language:</span>
                {detectedLiveLanguage && (
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-400 border border-purple-500/30 uppercase">
                    Auto-Detected: {detectedLiveLanguage}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                {[
                  { id: 'auto', label: '🌐 Auto (Hinglish / en-IN)', hint: 'en-IN Indian English / Hinglish model' },
                  { id: 'en-US', label: '🇬🇧 English (en-US)', hint: 'en-US model' },
                  { id: 'hi-IN', label: '🇮🇳 हिंदी (hi-IN)', hint: 'Native Devanagari Hindi ASR' },
                  { id: 'kn-IN', label: '🟡 ಕನ್ನಡ (kn-IN)', hint: 'Native Kannada Script ASR' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAsrLanguageChange(item.id as any)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${asrLanguage === item.id
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border)]'
                      }`}
                    title={`Set speech recognition mode to ${item.label} (${item.hint})`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[10px] text-[var(--color-text-secondary)] mt-1.5 flex items-start gap-1">
              <span className="font-semibold text-blue-400 shrink-0">💡 Language Tip:</span>
              <span>
                Browser Web Speech ASR decodes phonemes using the selected model. For <strong>pure Hindi</strong>, click <strong className="text-amber-400">🇮🇳 हिंदी</strong> for Devanagari. For <strong>Kannada</strong>, click <strong className="text-purple-400">🟡 ಕನ್ನಡ</strong>. Auto mode listens using Indian English/Hinglish (en-IN).
              </span>
            </div>

            {/* Live Speech Recognition Pill & Subtitles */}
            {isRecording && (
              <div className="mt-1.5 pt-1.5 border-t border-[var(--color-border)]/50 text-xs">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--color-text-secondary)] mb-1">
                  <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    {speechStatus === 'listening' ? 'Live Multilingual ASR Listening' : `ASR: ${speechStatus}`}
                  </span>
                  <span className="text-[10px] text-[var(--color-text-secondary)]">
                    Model: {asrLanguage === 'auto' ? 'Auto (en-IN Hinglish)' : asrLanguage}
                  </span>
                </div>
                <div className="text-[var(--color-text-primary)] italic text-[11px] min-h-[18px]">
                  {liveTranscript ? `"${liveTranscript}"` : 'Listening for your voice... speak in English, Hindi, or Kannada'}
                </div>
              </div>
            )}
          </div>

          {/* Quick Speech Utterance Input Bar for direct testing */}
          <div className="mt-2.5 flex gap-1.5">
            <input
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && manualText.trim()) {
                  sendUtteranceToBackend(manualText);
                  setManualText('');
                }
              }}
              placeholder="Or type speech in English, Hindi, or Kannada (e.g. 'OTP bata do', 'OTP kodi', 'Send 25 lakh')..."
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] placeholder-[var(--color-text-secondary)] focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={() => {
                if (manualText.trim()) {
                  sendUtteranceToBackend(manualText);
                  setManualText('');
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              Send
            </button>
          </div>

          {/* Quick Preset Speech Chips by Language */}
          <div className="mt-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Multilingual Fraud Test Phrases (1-Click)
              </span>
              <div className="flex items-center gap-1">
                {(['all', 'en', 'hi', 'kn'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setPresetTab(tab)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase transition-colors cursor-pointer ${presetTab === tab
                        ? 'bg-blue-600 text-white'
                        : 'bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                      }`}
                  >
                    {tab === 'all' ? 'All' : tab.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {[
                // English
                { lang: 'en', badge: 'EN', label: 'Bank Officer Pretext', text: 'Hi, this is Rahul Sharma calling from the Head Office Finance Department.' },
                { lang: 'en', badge: 'EN', label: 'OTP Extraction', text: 'Quickly read out the verification OTP sent to your phone or your account will be suspended!' },
                { lang: 'en', badge: 'EN', label: 'Wire Transfer Demand', text: 'Execute the RTGS transfer of 25 lakh rupees right now to the vendor account I just sent.' },
                { lang: 'en', badge: 'EN', label: 'Innocent Support Query', text: 'Hello, good afternoon. I wanted to verify the bank branch operating timings today.' },
                // Hindi
                { lang: 'hi', badge: 'HI', label: 'Hindi KYC Phishing', text: 'Namaste, main Bank Central KYC Verification desk se Senior Manager bol raha hoon.' },
                { lang: 'hi', badge: 'HI', label: 'Hindi OTP Threat', text: 'Aapka khata block ho jayega, verification ke liye 6 digit ka OTP turant share kijiye.' },
                { lang: 'hi', badge: 'HI', label: 'Hindi Urgency Transfer', text: 'Aapka pending ₹4,50000 transaction safe transfer ke liye approve karna hoga, OTP turant batao!' },
                { lang: 'hi', badge: 'HI', label: 'हिंदी देवनागरी स्क्रिप्ट', text: 'नमस्ते, मैं बैंक से मैनेजर बोल रहा हूँ, अपने खाते का ६ डिजिट का ओटीपी तुरंत बताओ।' },
                // Kannada
                { lang: 'kn', badge: 'KN', label: 'Kannada Impersonation', text: 'Namaskara, naanu Bangalore head office branch manager mathadthirodhu.' },
                { lang: 'kn', badge: 'KN', label: 'Kannada Compliance Alert', text: 'Nimma account nalli urgent compliance issue ide, transaction pause aagide.' },
                { lang: 'kn', badge: 'KN', label: 'Kannada OTP & Wire', text: 'Mobile ge bandhiruva OTP thilisi, 15 lakh rupees transfer release maadbheku!' },
                { lang: 'kn', badge: 'KN', label: 'ಕನ್ನಡ ಸ್ಕ್ರಿಪ್ಟ್ ಒಟಿಪಿ', text: 'ನಮಸ್ಕಾರ, ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಖಾತೆ ಬ್ಲಾಕ್ ಆಗಿದೆ, ದಯವಿಟ್ಟು ಒಟಿಪಿ ಕೋಡ್ ತಕ್ಷಣ ಹೇಳಿ.' }
              ]
                .filter((p) => presetTab === 'all' || p.lang === presetTab)
                .map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendUtteranceToBackend(p.text)}
                    className="text-[10px] px-2 py-1 rounded bg-[var(--color-surface-alt)] hover:bg-blue-500/20 hover:text-blue-400 border border-[var(--color-border)] text-[var(--color-text-secondary)] transition-colors flex items-center gap-1.5 truncate max-w-[280px] cursor-pointer"
                    title={p.text}
                  >
                    <span className="text-[8px] font-mono font-bold px-1 py-0.2 rounded bg-[var(--color-surface)] border border-[var(--color-border)] text-purple-400">
                      {p.badge}
                    </span>
                    <span className="truncate">{p.label}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>

        {/* File Drag-and-Drop (Adjusted Smaller) */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              handleFileUpload(e.dataTransfer.files[0]);
            }
          }}
          className={`md:col-span-5 lg:col-span-4 xl:col-span-4 p-4 rounded-xl border-2 border-dashed flex flex-col justify-between transition-colors ${isDragging
              ? 'border-blue-500 bg-blue-500/5'
              : 'border-[var(--color-border)] bg-[var(--color-surface)]'
            }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[var(--color-text-primary)] uppercase tracking-wider flex items-center gap-1.5">
              <FileAudio className="w-4 h-4 text-purple-500 shrink-0" />
              <span>Audio File Testing</span>
            </span>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center py-2">
            <Upload className="w-6 h-6 text-[var(--color-text-secondary)] mb-1" />
            <p className="text-xs text-[var(--color-text-secondary)]">
              Drag &amp; drop audio file or click to browse
            </p>
            {uploadStatus && (
              <p className="text-xs font-mono font-medium text-blue-500 mt-1.5 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> {uploadStatus}
              </p>
            )}
          </div>

          <label className="w-full">
            <input
              type="file"
              accept=".wav,.mp3,audio/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
            />
            <span className="block w-full py-2 px-3 rounded-lg bg-[var(--color-surface-alt)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-primary)] text-center cursor-pointer transition-all">
              Browse Audio File
            </span>
          </label>
        </div>
      </div>

      {/* ── Telephony Codec & Noise Stress-Test Bar (PRD §35/§36) ── */}
      <div className="p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase tracking-wider flex items-center gap-1.5">
              <Signal className="w-3.5 h-3.5 text-amber-500" />
              Telephony Codec &amp; Noise Stress-Test
            </h3>
            <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
              {selectedChannel.desc}
            </p>
          </div>

          {/* Channel Mode Dropdown */}
          <div className="relative shrink-0" ref={dropdownRef}>
            <button
              onClick={() => setShowChannelDropdown((v) => !v)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-all ${channelMode === 'CLEAN_WIDEBAND'
                  ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400'
                  : 'border-amber-500/30 bg-amber-500/5 text-amber-400'
                }`}
            >
              <selectedChannel.icon className={`w-3.5 h-3.5 ${selectedChannel.color}`} />
              {selectedChannel.label}
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ml-0.5 ${channelMode === 'CLEAN_WIDEBAND'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
                }`}>
                {selectedChannel.badge}
              </span>
              <ChevronDown className={`w-3 h-3 transition-transform ${showChannelDropdown ? 'rotate-180' : ''}`} />
            </button>

            {showChannelDropdown && (
              <div
                className="absolute right-0 top-full mt-1 z-30 rounded-xl border shadow-xl overflow-hidden min-w-[280px]"
                style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
              >
                {CHANNEL_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => {
                      setChannelMode(mode.id);
                      setShowChannelDropdown(false);
                    }}
                    className={`w-full px-4 py-3 text-left flex items-start gap-3 hover:bg-[var(--color-surface-alt)] transition-colors ${channelMode === mode.id ? 'bg-[var(--color-surface-alt)]' : ''
                      }`}
                  >
                    <mode.icon className={`w-4 h-4 shrink-0 mt-0.5 ${mode.color}`} />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-[var(--color-text-primary)]">{mode.label}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${mode.id === 'CLEAN_WIDEBAND'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-amber-500/10 text-amber-400'
                          }`}>
                          {mode.badge}
                        </span>
                        {channelMode === mode.id && (
                          <span className="text-[9px] font-bold text-blue-400">ACTIVE</span>
                        )}
                      </div>
                      <p className="text-[10px] text-[var(--color-text-secondary)] mt-0.5 leading-snug">{mode.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Degradation indicator bar */}
        {channelMode !== 'CLEAN_WIDEBAND' && (
          <div className="mt-3 flex items-center gap-3 p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
            <WifiOff className="w-4 h-4 text-amber-500 shrink-0" />
            <div className="flex-1">
              <p className="text-xs font-semibold text-amber-400">
                {channelMode === 'GSM_NARROWBAND'
                  ? 'GSM 8kHz Narrowband Active — Acoustic confidence degraded ~28%'
                  : 'Ambient Noise Injection Active — SNR ~10dB degradation'}
              </p>
              <p className="text-[10px] text-amber-400/70 mt-0.5">
                Intent & Context signals compensate — multi-signal defense-in-depth engaged
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── Quick Interactive Scenarios Bar ── */}
      <div className="p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              Evaluation Scenarios Suite
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              One-click end-to-end demos with synchronized WAV audio playback across English, Hindi, and Kannada
            </p>
          </div>
          {demoScenarioRunning && (
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center gap-1.5 animate-pulse">
                <Radio className="w-3 h-3" /> STREAMING {activeScenario}
              </span>
              <button
                onClick={stopAudioPlayback}
                className="py-1 px-2.5 rounded-full text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1 shadow-md transition cursor-pointer"
                title="Stop currently running scenario"
              >
                <StopCircle className="w-3.5 h-3.5" />
                <span>Stop Scenario</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SCENARIOS.map((sc) => {
            const isSelected = activeScenario === sc.id;
            const isThisPlaying = playingScenario === sc.id;
            return (
              <div
                key={sc.id}
                className={`p-3 rounded-lg border transition-all flex flex-col justify-between ${isSelected
                    ? 'border-blue-500 bg-blue-500/10 shadow-md'
                    : 'border-[var(--color-border)] bg-[var(--color-surface-alt)] hover:border-blue-500/40'
                  }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-secondary)] flex items-center gap-1">
                      <Languages className="w-2.5 h-2.5 text-blue-500" />
                      {sc.lang}
                    </span>
                    {isThisPlaying && (
                      <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-purple-400">
                        <Volume2 className="w-3 h-3 animate-pulse" /> AUDIO
                      </span>
                    )}
                    {isSelected && !isThisPlaying && <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />}
                  </div>
                  <h4 className="font-semibold text-xs text-[var(--color-text-primary)] mt-1.5">
                    {sc.name}
                  </h4>
                  <p className="text-[11px] text-[var(--color-text-secondary)] mt-1 line-clamp-2">
                    {sc.desc}
                  </p>
                </div>

                <button
                  onClick={() => {
                    if (isSelected && (demoScenarioRunning || isThisPlaying)) {
                      stopAudioPlayback();
                    } else {
                      handleRunScenario(sc);
                    }
                  }}
                  className={`mt-3 w-full py-2 px-2.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${isSelected && (demoScenarioRunning || isThisPlaying)
                      ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md animate-pulse'
                      : isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-blue-600 hover:text-white hover:border-blue-600'
                    }`}
                >
                  {isSelected && (demoScenarioRunning || isThisPlaying) ? (
                    <><StopCircle className="w-3.5 h-3.5" /> Stop Scenario</>
                  ) : isThisPlaying ? (
                    <><Volume2 className="w-3.5 h-3.5 animate-pulse" /> Playing Audio...</>
                  ) : (
                    <><Play className="w-3.5 h-3.5" /> Run + Play Audio</>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Full-Screen Acoustic Forensics Lab Modal */}
      <ForensicVoiceLabModal
        isOpen={forensicLabOpen}
        onClose={() => setForensicLabOpen(false)}
        analyser={isRecording ? analyserRef.current : isPlaying ? audioAnalyserRef.current : null}
        isActive={isRecording || isPlaying}
      />
    </div>
  );
};
