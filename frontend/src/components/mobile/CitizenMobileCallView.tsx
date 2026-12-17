import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  PhoneOff, 
  Phone,
  MicOff, 
  Volume2, 
  VolumeX,
  Grid, 
  User, 
  Lock, 
  AlertTriangle, 
  ChevronUp, 
  X, 
  PhoneCall,
  RotateCcw
} from 'lucide-react';
import { useAppStore } from '../../store/appStore';

interface CitizenMobileCallViewProps {
  onClose?: () => void;
  isStandalone?: boolean;
}

export const CitizenMobileCallView: React.FC<CitizenMobileCallViewProps> = ({ 
  onClose, 
  isStandalone = false 
}) => {
  const { 
    evaluation, 
    transcript, 
    interimTranscript, 
    sessionId, 
    setEvaluation,
    addTranscriptEntry,
    clearTranscript,
    setDemoScenarioRunning,
    mobileCallStatus,
    setMobileCallStatus
  } = useAppStore();

  // Call connection lifecycle state machine ('incoming' -> 'connecting' -> 'active' -> 'ended' | 'locked')
  const isCallActive = mobileCallStatus === 'active' || mobileCallStatus === 'connecting';
  const [callDurationSec, setCallDurationSec] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [dialedDigits, setDialedDigits] = useState('');
  const [accountLocked, setAccountLocked] = useState(false);
  const [locking, setLocking] = useState(false);
  const [incidentId, setIncidentId] = useState<string | null>(null);
  const [simDrawerOpen, setSimDrawerOpen] = useState(false);

  // In-Call Audio playback state
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isPlayingOrPendingRef = useRef(false);

  const lastVibratedRef = useRef<number>(0);

  // Helper to get or lazily create a robust native HTML5 Audio element
  const getOrCreateAudio = () => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.setAttribute('playsinline', 'true');
      audio.setAttribute('webkit-playsinline', 'true');

      // Set audio session category on iOS Safari (iOS 15+) to playback over silent switch
      if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
        try {
          (navigator as any).audioSession.type = 'playback';
        } catch (e) {
          // ignore
        }
      }

      audio.onplay = () => {
        setAudioPlaying(true);
        setAudioError(null);
      };

      audio.onpause = () => {
        setAudioPlaying(false);
      };

      audio.onerror = () => {
        const err = audio.error;
        const msg = err ? `Error ${err.code}: ${err.message || 'Media decode failed'}` : 'Audio error';
        console.warn('Audio element error:', msg);
        setAudioError(msg);
        setAudioPlaying(false);
        isPlayingOrPendingRef.current = false;
      };

      audioRef.current = audio;
    }
    return audioRef.current;
  };

  // Clean up playback on unmount
  useEffect(() => {
    return () => {
      isPlayingOrPendingRef.current = false;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  // Helper to play caller audio (.mp3 for universal iOS Safari / Android Chrome support)
  const playInCallAudio = (url: string) => {
    const audio = getOrCreateAudio();

    // Avoid redundant re-assignment if identical file is already playing
    const currentPath = audio.src ? audio.src.split('?')[0] : '';
    const targetPath = url.split('?')[0];

    if (currentPath.endsWith(targetPath) && !audio.paused && isPlayingOrPendingRef.current) {
      return;
    }

    isPlayingOrPendingRef.current = true;
    if (!currentPath.endsWith(targetPath) || !audio.src) {
      audio.src = url;
      audio.load();
    }
    audio.muted = isMuted;
    audio.volume = isSpeaker ? 1.0 : 0.5;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setAudioPlaying(true);
          setAudioError(null);
        })
        .catch((err) => {
          if (err.name !== 'AbortError') {
            console.warn('Audio play notice:', err);
            setAudioError(err.message || 'Auto-play blocked by phone');
            setAudioPlaying(false);
            isPlayingOrPendingRef.current = false;
          }
        });
    }

    audio.onended = () => {
      isPlayingOrPendingRef.current = false;
      setAudioPlaying(false);
    };
  };

  const stopInCallAudio = () => {
    isPlayingOrPendingRef.current = false;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setAudioPlaying(false);
  };

  // Handle Citizen Answering / Connecting the Call (Direct User Gesture)
  const handleAcceptCall = async () => {
    if (mobileCallStatus !== 'incoming') return;
    setMobileCallStatus('connecting');
    setCallDurationSec(0);
    setAccountLocked(false);
    setAudioError(null);

    // Hardware Audio Wake-Up for iOS CoreAudio and Android MediaServer
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        const ctx = new AudioCtxClass();
        ctx.resume().then(() => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          gain.gain.value = 0.001;
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.05);
        }).catch(() => {});
      }
    } catch (e) {}

    // 1. Play real PCM WAV audio immediately inside the click/touch event
    const audioUrl = `/audio-samples/sample_ai_impersonation.wav?v=3`;
    playInCallAudio(audioUrl);

    // 2. Mark active in persistent state machine
    setMobileCallStatus('active');

    // 3. Trigger Scenario B on backend so desktop SOC dashboard and phone sync simultaneously
    try {
      await fetch(`/api/scenarios/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario_id: 'SCENARIO_B', session_id: sessionId })
      });
    } catch (e) {
      console.warn('Failed to start scenario on backend:', e);
    }
  };

  // Handle Declining the Incoming Call
  const handleDeclineCall = async () => {
    stopInCallAudio();
    setMobileCallStatus('ended');
    setCallDurationSec(0);
    try {
      await fetch(`/sessions/${sessionId}/hangup?reason=CITIZEN_DECLINED`, {
        method: 'POST'
      });
    } catch (e) {
      console.warn('Decline notify error:', e);
    }
  };

  // Handle Standard Citizen Hangup (Terminates call on mobile + desktop)
  const handleHangupCall = async () => {
    stopInCallAudio();
    setMobileCallStatus('ended');
    setCallDurationSec(0);
    try {
      await fetch(`/sessions/${sessionId}/hangup?reason=CITIZEN_HANGUP`, {
        method: 'POST'
      });
    } catch (e) {
      console.warn('Hangup notify error:', e);
    }
  };

  // WebSocket connection for real-time bi-directional synchronization (via same-origin proxy)
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/${sessionId}`;
    const ws = new WebSocket(wsUrl);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'RISK_UPDATE') {
          if (data.evaluation) setEvaluation(data.evaluation);
          if (data.transcript_entry) addTranscriptEntry(data.transcript_entry);
        } else if (data.type === 'DEMO_STARTED') {
          setMobileCallStatus('active');
          setCallDurationSec(0);
          setAccountLocked(false);
          if (data.evaluation) setEvaluation(data.evaluation);

          // Only trigger playback if not already started by the user gesture
          if (!isPlayingOrPendingRef.current) {
            const rawFile = data.audio_file || 'sample_ai_impersonation.wav';
            const audioFile = rawFile.replace(/\.mp3$/i, '.wav');
            const targetUrl = `/audio-samples/${audioFile}`;
            playInCallAudio(targetUrl);
          }
        } else if (data.type === 'CALL_HUNG_UP') {
          // Immediately terminate call across mobile phone
          stopInCallAudio();
          setMobileCallStatus('ended');
          setCallDurationSec(0);
          if (
            data.transaction_status === 'BLOCKED' || 
            data.reason === 'CITIZEN_MOBILE_PANIC_LOCK' || 
            data.reason === 'FRAUD_DROP' || 
            data.reason === 'VERIFY_FAILED'
          ) {
            setAccountLocked(true);
            setIncidentId(`INC-${Math.random().toString(36).substring(2, 7).toUpperCase()}`);
          }
          if (data.evaluation) setEvaluation(data.evaluation);
        } else if (data.type === 'SESSION_RESET') {
          // Guard: background SESSION_RESET must NOT interrupt an active connected call
          if (mobileCallStatus === 'ended') {
            setMobileCallStatus('incoming');
            setCallDurationSec(0);
            setAccountLocked(false);
            stopInCallAudio();
            clearTranscript();
          }
          if (data.evaluation) setEvaluation(data.evaluation);
        } else if (data.type === 'TRANSACTION_ACTION') {
          if (data.transaction_status === 'BLOCKED' || data.action === 'VERIFY_FAILED') {
            stopInCallAudio();
            setMobileCallStatus('locked');
            setCallDurationSec(0);
            setAccountLocked(true);
            setIncidentId(`INC-${Math.random().toString(36).substring(2, 7).toUpperCase()}`);
          }
          if (data.evaluation) setEvaluation(data.evaluation);
        }
      } catch (e) {
        console.error('Mobile WS error', e);
      }
    };

    return () => {
      ws.close();
      stopInCallAudio();
    };
  }, [sessionId, setEvaluation, addTranscriptEntry, clearTranscript, mobileCallStatus, setMobileCallStatus]);

  // Call duration ticker — only runs while the call is connected and active
  useEffect(() => {
    if (!isCallActive || accountLocked) return;
    const interval = setInterval(() => {
      setCallDurationSec(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isCallActive, accountLocked]);

  // Format MM:SS
  const formatDuration = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const riskScore = evaluation?.risk_score ?? 8.0;
  const riskState = evaluation?.risk_state ?? 'SAFE';
  const isCritical = riskState === 'CRITICAL' || riskScore >= 75;
  const isSuspicious = riskState === 'SUSPICIOUS' || (riskScore >= 50 && riskScore < 75);

  // HTML5 Vibration API for citizen haptic feedback on CRITICAL fraud
  useEffect(() => {
    if (isCallActive && isCritical && !accountLocked) {
      const now = Date.now();
      if (now - lastVibratedRef.current > 5000) {
        lastVibratedRef.current = now;
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate([300, 150, 300, 150, 400]);
          } catch {
            // Safe fallback on browsers restricting vibration
          }
        }
      }
    }
  }, [isCallActive, isCritical, accountLocked]);

  // Handle 1-Tap [Drop Call & Lock NetBanking]
  const handleDropCallAndLock = async () => {
    setLocking(true);
    stopInCallAudio();
    setMobileCallStatus('locked');
    const incId = `INC-MOB-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    setIncidentId(incId);

    try {
      await fetch(`/sessions/${sessionId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          action: 'VERIFY_FAILED',
          verification_method: 'CITIZEN_MOBILE_PANIC_LOCK',
          verification_result: 'FAILED_FRAUD_CONFIRMED',
          operator_id: 'CITIZEN-APP-SELF',
          operator_role: 'L1_ANALYST',
          notes: `EMERGENCY ACTION: Citizen dropped call and locked NetBanking after VEYLORA detected ${riskState} synthetic voice impersonation.`
        })
      });

      if (evaluation) {
        setEvaluation({
          ...evaluation,
          transaction_status: 'BLOCKED',
          verification_status: 'VERIFIED_FRAUD'
        });
      }
    } catch (e) {
      console.error('Failed to trigger emergency lock', e);
    } finally {
      setLocking(false);
      setAccountLocked(true);
      setDemoScenarioRunning(false);
    }
  };

  // Full reset handler: restarts call to incoming state with 00:00 timer
  const handleResetCall = async () => {
    stopInCallAudio();
    setMobileCallStatus('incoming');
    setAccountLocked(false);
    setCallDurationSec(0);
    setDialedDigits('');
    clearTranscript();

    try {
      await fetch(`/sessions/${sessionId}/reset`, {
        method: 'POST'
      });
    } catch (e) {
      console.warn('Failed to reset session on backend:', e);
    }

    setEvaluation({
      session_id: sessionId,
      risk_score: 8.0,
      risk_state: 'SAFE',
      signals: {
        synthetic_voice: { risk: 8.0, confidence: 0.95, available: true, reason: 'Natural acoustic harmonics', timestamp: Date.now() },
        injection: { risk: 5.0, confidence: 0.95, available: true, reason: 'Clean continuous stream', timestamp: Date.now() },
        intent: { risk: 5.0, confidence: 0.95, available: true, reason: 'Awaiting speech input', timestamp: Date.now() },
        context: { risk: 15.0, confidence: 0.95, available: true, reason: 'Verified baseline profile', timestamp: Date.now() }
      },
      recommendation: 'ALLOW',
      reasons: ['No suspicious signals observed'],
      degraded: false,
      transaction_status: 'ACTIVE',
      timestamp: Date.now()
    });
  };

  // Recent speech snippet
  const recentTranscript = transcript[transcript.length - 1]?.text || interimTranscript || 'Listening to incoming call audio stream...';
  const recentIntents = transcript[transcript.length - 1]?.intents || [];

  return (
    <div className={`relative flex flex-col justify-between bg-gradient-to-b from-slate-900 via-slate-950 to-black text-white select-none overflow-hidden ${
      isStandalone ? 'w-screen h-screen' : 'w-full h-full max-w-[380px] max-h-[760px] rounded-[48px] shadow-2xl border-[6px] border-slate-700/80 ring-1 ring-white/10'
    }`}>
      {/* Phone Notch & Status Bar */}
      <div className="pt-3 px-7 flex items-center justify-between text-xs text-slate-400 font-mono shrink-0 z-20">
        <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        <div className="w-20 h-4 bg-black rounded-full border border-slate-800 flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-slate-800" />
        </div>
        <div className="flex items-center gap-1.5 text-[10px]">
          <span>5G</span>
          <span>100%</span>
          {onClose && (
            <button 
              onClick={onClose} 
              className="ml-2 p-1 rounded-full bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              title="Close phone preview"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* ── State 1: Incoming Ringing Call (Awaiting Citizen Answer) ── */}
      {mobileCallStatus === 'incoming' && !accountLocked && (
        <div className="flex-1 flex flex-col justify-between p-6 text-center z-10 animate-in fade-in duration-300">
          {/* Top VEYLORA Guard Banner */}
          <div className="pt-2">
            <div className="inline-flex items-center gap-1.5 py-1 px-3 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold tracking-wider uppercase backdrop-blur-md shadow-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>VEYLORA Mobile Shield Active</span>
            </div>
          </div>

          {/* Caller Profile & Ringing Wave Animation */}
          <div className="space-y-4 my-auto">
            <div className="relative mx-auto w-28 h-28 flex items-center justify-center">
              {/* Outer pulsing rings */}
              <div className="absolute inset-0 rounded-full bg-blue-500/20 animate-ping opacity-40" />
              <div className="absolute -inset-3 rounded-full border border-blue-500/30 animate-pulse" />
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-slate-800 to-slate-700 border-2 border-slate-500/60 flex items-center justify-center shadow-2xl text-blue-400">
                <User className="w-12 h-12" />
              </div>
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-white">Central Bank KYC Support</h2>
              <p className="text-sm font-mono text-slate-300">+91 98450-XXXXX</p>
              <p className="text-xs text-blue-400 font-medium pt-1 animate-pulse">
                Incoming Voice Call • Fraud Protected
              </p>
            </div>
          </div>

          {/* Incoming Call Action Controls */}
          <div className="pb-6 space-y-4">
            <div className="flex items-center justify-around px-4">
              {/* Decline Button */}
              <div className="flex flex-col items-center gap-1.5">
                <button
                  onClick={handleDeclineCall}
                  className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white flex items-center justify-center shadow-lg shadow-rose-600/30 transition cursor-pointer"
                  title="Decline Call"
                >
                  <PhoneOff className="w-7 h-7" />
                </button>
                <span className="text-xs text-slate-400 font-medium">Decline</span>
              </div>

              {/* Accept Call Button (Unlocks Audio and Starts Call) */}
              <div className="flex flex-col items-center gap-1.5">
                <button
                  onClick={handleAcceptCall}
                  disabled={mobileCallStatus !== 'incoming'}
                  className={`w-20 h-20 rounded-full text-white flex items-center justify-center shadow-2xl shadow-emerald-500/60 ring-4 ring-emerald-400/40 transition-transform active:scale-95 ${
                    mobileCallStatus === 'incoming'
                      ? 'bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 animate-pulse cursor-pointer'
                      : 'bg-emerald-700 opacity-60 cursor-not-allowed'
                  }`}
                  title="Accept Call and Start Audio"
                >
                  <Phone className="w-9 h-9 fill-current" />
                </button>
                <span className="text-xs text-emerald-400 font-bold">
                  Accept Call
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              Tap <strong>Accept Call</strong> to connect live audio and start VEYLORA analysis
            </p>
          </div>
        </div>
      )}

      {/* ── State 2: Active Connected In-Call Screen ── */}
      {isCallActive && !accountLocked && (
        <>
          {/* Top Floating VEYLORA Shield Pill */}
          <div className="px-5 pt-3 shrink-0 z-20">
            <div className={`p-2.5 rounded-2xl border transition-all duration-300 backdrop-blur-md shadow-lg flex items-center justify-between gap-3 ${
              isCritical
                ? 'bg-rose-950/80 border-rose-500/60 text-rose-200 animate-pulse ring-2 ring-rose-500/50'
                : isSuspicious
                ? 'bg-amber-950/80 border-amber-500/60 text-amber-200 ring-1 ring-amber-500/40'
                : 'bg-slate-900/80 border-emerald-500/40 text-emerald-300'
            }`}>
              <div className="flex items-center gap-2">
                <div className={`p-1.5 rounded-xl ${
                  isCritical ? 'bg-rose-500 text-white animate-bounce' : isSuspicious ? 'bg-amber-500 text-black' : 'bg-emerald-500 text-black'
                }`}>
                  {isCritical ? <ShieldAlert className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold tracking-wider uppercase">VEYLORA Shield</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-black/40 font-mono font-bold">
                      {Math.round(riskScore)}%
                    </span>
                  </div>
                  <div className="text-[10px] font-semibold truncate max-w-[170px]">
                    {isCritical
                      ? '⚠️ CRITICAL: Cloned AI Voice Detected!'
                      : isSuspicious
                      ? '⚡ Caution: Suspicious Pretext Patterns'
                      : 'Protected: Natural Human Voice'}
                  </div>
                </div>
              </div>

              <div className={`text-[9px] font-extrabold px-2 py-1 rounded-full uppercase border shrink-0 ${
                isCritical 
                  ? 'bg-rose-500 text-white border-rose-400' 
                  : isSuspicious 
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/40' 
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
              }`}>
                {riskState}
              </div>
            </div>
          </div>

          {/* Caller Identity Card */}
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center z-10 space-y-3 mt-1">
            <div className="relative">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold transition-all shadow-xl ${
                isCritical
                  ? 'bg-rose-600/30 border-2 border-rose-500 text-rose-300 ring-8 ring-rose-500/20 animate-pulse'
                  : 'bg-slate-800 border-2 border-slate-600 text-slate-300'
              }`}>
                <User className="w-10 h-10" />
              </div>
              {isCritical && (
                <div className="absolute -top-1 -right-1 bg-rose-500 text-white p-1 rounded-full shadow-md animate-bounce">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </div>
              )}
            </div>

            <div>
              <h2 className="text-base font-bold tracking-tight text-white">Central Bank KYC Support</h2>
              <p className="text-xs font-mono text-slate-400 mt-0.5">+91 98450-XXXXX</p>
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-emerald-400 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{formatDuration(callDurationSec)}</span>
                {audioPlaying ? (
                  <span className="flex items-center gap-1 ml-2 text-sky-400 text-[10px] bg-sky-950/70 border border-sky-500/40 px-2 py-0.5 rounded-full">
                    <Volume2 className="w-3 h-3 animate-pulse text-sky-400" />
                    <span>Caller Voice Live</span>
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      playInCallAudio('/audio-samples/sample_ai_impersonation.mp3?v=2');
                    }}
                    className="ml-2 flex items-center gap-1 text-emerald-300 text-[10px] font-bold bg-emerald-950/90 border border-emerald-400/60 px-2 py-0.5 rounded-full shadow-md animate-bounce cursor-pointer hover:bg-emerald-900"
                    title="Tap to start or unmute audio"
                  >
                    <Volume2 className="w-3 h-3 fill-current" />
                    <span>🔊 Tap to Unmute</span>
                  </button>
                )}
              </div>
              {audioError && (
                <p className="text-[10px] text-amber-400 font-mono bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/30 mt-1 inline-block max-w-[280px] truncate">
                  Audio: {audioError}
                </p>
              )}
            </div>

            {/* Critical Attack Warning Banner */}
            {isCritical && (
              <div className="w-full p-2.5 rounded-xl bg-rose-950/90 border border-rose-500/80 text-left space-y-1 animate-in fade-in zoom-in-95">
                <div className="flex items-center gap-1.5 text-rose-400 text-[10px] font-bold uppercase">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  FRAUD ATTACK IN PROGRESS
                </div>
                <p className="text-[11px] text-rose-200 leading-snug">
                  Caller voice is synthetically generated. Under <strong>NO circumstances</strong> share OTPs, PINs, or authorize RTGS transfers!
                </p>
              </div>
            )}

            {/* Real-time Subtitle Banner */}
            <div className="w-full p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-left space-y-1">
              <div className="flex items-center justify-between text-[9px] font-semibold text-slate-400 uppercase">
                <span>Live Audio Transcript</span>
                {recentIntents.length > 0 && (
                  <span className="text-rose-400 font-bold">Intent: {recentIntents[0]}</span>
                )}
              </div>
              <p className="text-xs text-slate-200 line-clamp-2 italic font-sans">
                "{recentTranscript}"
              </p>
            </div>
          </div>

          {/* Phone Action Grid with Clear Labels */}
          <div className="px-6 py-4 space-y-4 shrink-0 z-20">
            <div className="grid grid-cols-3 gap-3 text-center">
              {/* 1. Mute Button */}
              <div className="flex flex-col items-center gap-1">
                <button
                  onClick={() => {
                    const next = !isMuted;
                    setIsMuted(next);
                    if (audioRef.current) audioRef.current.muted = next;
                  }}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition cursor-pointer shadow-md ${
                    isMuted ? 'bg-white text-slate-900 ring-2 ring-white/50' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                  title="Toggle Microphone Mute"
                >
                  <MicOff className="w-6 h-6" />
                </button>
                <span className="text-[11px] text-slate-400 font-medium">{isMuted ? 'Unmute' : 'Mute'}</span>
              </div>

              {/* 2. Middle Button: DTMF Dialpad */}
              <div className="flex flex-col items-center gap-1">
                <button
                  onClick={() => setKeypadOpen(!keypadOpen)}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition cursor-pointer shadow-md ${
                    keypadOpen ? 'bg-blue-600 text-white ring-2 ring-blue-400/50' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                  title="Open in-call DTMF dialpad"
                >
                  <Grid className="w-6 h-6" />
                </button>
                <span className="text-[11px] text-slate-400 font-medium">Keypad</span>
              </div>

              {/* 3. Speaker Button */}
              <div className="flex flex-col items-center gap-1">
                <button
                  onClick={() => {
                    const next = !isSpeaker;
                    setIsSpeaker(next);
                    if (audioRef.current) {
                      audioRef.current.volume = next ? 1.0 : 0.4;
                      if (audioRef.current.paused) {
                        audioRef.current.play().catch(() => {});
                      }
                    } else {
                      playInCallAudio('/audio-samples/sample_ai_impersonation.mp3?v=2');
                    }
                  }}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition cursor-pointer shadow-md ${
                    isSpeaker ? 'bg-white text-slate-900 ring-2 ring-white/50' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                  title="Toggle Speaker / Earpiece"
                >
                  {isSpeaker ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
                </button>
                <span className="text-[11px] text-slate-400 font-medium">{isSpeaker ? 'Speaker' : 'Earpiece'}</span>
              </div>
            </div>

            {/* Dual In-Call Action Row: End Call & Emergency Panic Lock */}
            <div className="flex items-center gap-2.5">
              {/* 1. End Call Button (Hangs up call across phone & laptop) */}
              <button
                onClick={handleHangupCall}
                className="flex-1 py-3 px-3 rounded-2xl font-bold text-xs bg-slate-800 hover:bg-slate-700 active:bg-rose-700 text-slate-200 border border-slate-700/80 flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
                title="Hang up call everywhere"
              >
                <PhoneOff className="w-4 h-4 text-rose-400" />
                <span>End Call</span>
              </button>

              {/* 2. Emergency Panic Button (Drops Call + Freezes NetBanking Rails) */}
              <button
                onClick={handleDropCallAndLock}
                disabled={locking}
                className={`flex-1 py-3 px-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-xl transition-all cursor-pointer ${
                  isCritical
                    ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-rose-600/40 animate-pulse ring-2 ring-rose-400'
                    : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/20'
                }`}
                title="Drop call immediately and lock NetBanking"
              >
                <Lock className="w-4 h-4" />
                <span>{locking ? 'Locking...' : 'Lock NetBanking'}</span>
              </button>
            </div>

            {/* Evaluator Simulation Drawer */}
            <div className="pt-1">
              <button
                onClick={() => setSimDrawerOpen(!simDrawerOpen)}
                className="text-[10px] text-slate-400 hover:text-white flex items-center justify-center gap-1 mx-auto cursor-pointer"
              >
                <span>⚡ Evaluator Live Attack Simulator</span>
                <ChevronUp className={`w-3 h-3 transition-transform ${simDrawerOpen ? 'rotate-180' : ''}`} />
              </button>
              {simDrawerOpen && (
                <div className="mt-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2 animate-in fade-in">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={async () => {
                        setCallDurationSec(0);
                        playInCallAudio(`/audio-samples/sample_ai_impersonation.mp3`);
                        await fetch(`/api/scenarios/run`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ scenario_id: 'SCENARIO_B', session_id: sessionId })
                        });
                      }}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-rose-600/30 hover:bg-rose-600/50 text-rose-300 border border-rose-500/40 text-[10px] font-bold transition cursor-pointer"
                    >
                      Trigger Scenario B (AI Clone)
                    </button>
                    <button
                      onClick={async () => {
                        setCallDurationSec(0);
                        playInCallAudio(`/audio-samples/sample_genuine_support.mp3`);
                        await fetch(`/api/scenarios/run`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ scenario_id: 'SCENARIO_A', session_id: sessionId })
                        });
                      }}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold transition cursor-pointer"
                    >
                      Reset (Genuine)
                    </button>
                  </div>
                  <button
                    onClick={handleResetCall}
                    className="w-full py-1 text-[10px] text-slate-400 hover:text-white flex items-center justify-center gap-1 cursor-pointer border-t border-slate-800 pt-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Call &amp; Return to Ringing</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* DTMF Dialpad Overlay (The Middle Button action) */}
          {keypadOpen && (
            <div className="absolute inset-x-0 bottom-0 top-14 bg-slate-950/95 backdrop-blur-md rounded-t-[36px] border-t border-slate-700/80 p-5 flex flex-col justify-between z-30 animate-in slide-in-from-bottom duration-200">
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">In-Call DTMF Dialpad</span>
                  <button
                    onClick={() => setKeypadOpen(false)}
                    className="p-1 rounded-full bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Dialed digits display */}
                <div className="py-3 text-center">
                  <div className="text-2xl font-mono tracking-widest text-white h-8">
                    {dialedDigits || <span className="text-slate-600 text-xs">Touch keys to enter numbers</span>}
                  </div>
                </div>

                {/* 3x4 dialpad keys */}
                <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto">
                  {[
                    { num: '1', sub: '' },
                    { num: '2', sub: 'ABC' },
                    { num: '3', sub: 'DEF' },
                    { num: '4', sub: 'GHI' },
                    { num: '5', sub: 'JKL' },
                    { num: '6', sub: 'MNO' },
                    { num: '7', sub: 'PQRS' },
                    { num: '8', sub: 'TUV' },
                    { num: '9', sub: 'WXYZ' },
                    { num: '*', sub: '' },
                    { num: '0', sub: '+' },
                    { num: '#', sub: '' },
                  ].map((k) => (
                    <button
                      key={k.num}
                      onClick={() => setDialedDigits(prev => (prev + k.num).slice(-12))}
                      className="w-14 h-14 rounded-full bg-slate-800/90 hover:bg-slate-700 active:bg-blue-600 flex flex-col items-center justify-center text-white transition cursor-pointer border border-slate-700/60 shadow-md"
                    >
                      <span className="text-lg font-bold leading-none">{k.num}</span>
                      {k.sub && <span className="text-[7px] font-bold text-slate-400 leading-none mt-0.5">{k.sub}</span>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  onClick={() => setDialedDigits('')}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition cursor-pointer"
                >
                  Clear
                </button>
                <button
                  onClick={() => setKeypadOpen(false)}
                  className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition cursor-pointer"
                >
                  Hide Keypad
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── State 2b: Call Ended / Disconnected Screen ── */}
      {mobileCallStatus === 'ended' && !accountLocked && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-5 animate-in fade-in duration-300 z-10">
          <div className="w-20 h-20 rounded-full bg-slate-800/80 border-2 border-slate-700 text-rose-400 flex items-center justify-center shadow-lg shadow-rose-500/10">
            <PhoneOff className="w-9 h-9" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">Call Disconnected</h3>
            <p className="text-xs text-slate-400 font-mono">
              Call Duration: {formatDuration(callDurationSec)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-left space-y-1 text-xs w-full">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Session Shield</span>
              <span className="text-emerald-400 font-bold">SECURED</span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Final Risk Score</span>
              <span className="font-mono font-bold text-slate-200">{riskState} ({Math.round(riskScore)}/100)</span>
            </div>
          </div>
          <button
            onClick={handleResetCall}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Return to Incoming Screen</span>
          </button>
        </div>
      )}

      {/* ── State 3: Post-Freeze Secured State ── */}
      {accountLocked && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 animate-in fade-in duration-300 z-10">
          <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Lock className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">Call Dropped &amp; Accounts Secured</h3>
            <p className="text-xs text-slate-400 max-w-[280px]">
              VEYLORA has severed the connection and locked your NetBanking, UPI, and outbound RTGS/NEFT transfers.
            </p>
          </div>

          {/* Incident Seal */}
          <div className="w-full p-3 rounded-xl bg-slate-900 border border-slate-800 text-left space-y-1 text-xs">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Incident Reference</span>
              <span className="font-mono font-bold text-emerald-400">{incidentId}</span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Bank SOC Status</span>
              <span className="text-rose-400 font-semibold">FRAUD_PREVENTED</span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Protected Wire</span>
              <span className="font-mono font-bold text-white">₹ 25,00,000 (Secured)</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-left text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5" /> Next Steps:
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              Contact your bank branch directly at <strong>1800-425-3800</strong> or visit in person to review and unlock your account.
            </p>
          </div>

          <button
            onClick={handleResetCall}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Simulator Call (Start Fresh)</span>
          </button>
        </div>
      )}

      {/* iOS Home Indicator Bar */}
      <div className="pb-2 pt-1 flex justify-center shrink-0 z-20">
        <div className="w-32 h-1 bg-slate-600 rounded-full" />
      </div>
    </div>
  );
};
