import React, { useState, useEffect, useRef } from 'react';
import { 
  Smartphone, 
  X, 
  Copy, 
  Check, 
  ExternalLink, 
  QrCode,
  Wifi,
  Globe
} from 'lucide-react';
import QRCode from 'qrcode';
import { CitizenMobileCallView } from './CitizenMobileCallView';

import { useAppStore } from '../../store/appStore';

interface MobilePairingModalProps {
  onClose: () => void;
}

export const MobilePairingModal: React.FC<MobilePairingModalProps> = ({ onClose }) => {
  const { sessionId } = useAppStore();
  const [copied, setCopied] = useState(false);
  const [showSimulator, setShowSimulator] = useState(false);
  const [lanIp, setLanIp] = useState<string>('');
  const [useLanIp, setUseLanIp] = useState(true);
  const [customHost, setCustomHost] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Auto-detect local Wi-Fi / LAN IP from backend
  useEffect(() => {
    fetch('http://localhost:8000/api/network/lan-ip')
      .then(res => res.json())
      .then(data => {
        if (data.lan_ip && data.lan_ip !== 'localhost') {
          setLanIp(data.lan_ip);
        }
      })
      .catch(() => {
        if (window.location.hostname && window.location.hostname !== 'localhost') {
          setLanIp(window.location.hostname);
        }
      });
  }, []);

  // Compute active target mobile URL with synced session ID
  const port = window.location.port || '5173';
  const effectiveHost = customHost.trim() || (useLanIp && lanIp ? `${lanIp}:${port}` : window.location.host);
  const mobileUrl = `http://${effectiveHost}/?view=mobile&session=${encodeURIComponent(sessionId)}`;

  // Draw genuine, standard-compliant scannable QR Code onto Canvas
  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(
      canvasRef.current,
      mobileUrl,
      {
        width: 180,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'M',
      },
      (error) => {
        if (error) console.error('QR code generation error:', error);
      }
    );
  }, [mobileUrl]);

  const handleCopy = () => {
    navigator.clipboard.writeText(mobileUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className={`bg-[var(--color-surface)] border border-[var(--color-border)] rounded-3xl shadow-2xl overflow-hidden text-[var(--color-text-primary)] transition-all ${
          showSimulator ? 'max-w-4xl w-full flex flex-col md:flex-row' : 'max-w-lg w-full'
        }`}
        onClick={e => e.stopPropagation()}
      >
        {/* Left Side: QR Code & Pairing Info */}
        <div className={`p-6 flex flex-col justify-between space-y-5 ${showSimulator ? 'md:w-1/2 border-r border-[var(--color-border)]' : 'w-full'}`}>
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base">Citizen In-Call Mobile Shield</h3>
                </div>
                <p className="text-xs text-[var(--color-text-secondary)]">Scan with smartphone camera to pair</p>
              </div>
            </div>
            {!showSimulator && (
              <button 
                onClick={onClose} 
                className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-alt)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* QR Code Card */}
          <div className="p-5 rounded-2xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] flex flex-col items-center text-center space-y-3">
            {/* Real Canvas QR Code */}
            <div className="p-2 rounded-2xl bg-white shadow-xl flex items-center justify-center">
              <canvas ref={canvasRef} className="rounded-xl" />
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold text-[var(--color-text-primary)] flex items-center justify-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-blue-500" />
                Point Phone Camera at QR Code
              </span>
              <p className="text-[11px] text-[var(--color-text-secondary)] max-w-xs">
                {useLanIp && lanIp ? (
                  <span className="text-emerald-400 font-semibold flex items-center justify-center gap-1">
                    <Wifi className="w-3 h-3" /> Connect phone to same Wi-Fi ({lanIp})
                  </span>
                ) : (
                  <span>Ensure your smartphone is on the same local Wi-Fi / hotspot.</span>
                )}
              </p>
            </div>

            {/* Network Source Selector */}
            <div className="w-full flex items-center justify-between gap-1 p-1 bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] text-[10px]">
              <button
                onClick={() => { setUseLanIp(true); setCustomHost(''); }}
                className={`flex-1 py-1 px-2 rounded-lg font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                  useLanIp && !customHost ? 'bg-blue-600 text-white shadow-xs' : 'text-[var(--color-text-secondary)] hover:text-white'
                }`}
              >
                <Wifi className="w-3 h-3" />
                <span>Wi-Fi LAN ({lanIp || 'Detecting...'})</span>
              </button>
              <button
                onClick={() => { setUseLanIp(false); setCustomHost(''); }}
                className={`py-1 px-2.5 rounded-lg font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                  !useLanIp && !customHost ? 'bg-blue-600 text-white shadow-xs' : 'text-[var(--color-text-secondary)] hover:text-white'
                }`}
              >
                <Globe className="w-3 h-3" />
                <span>Localhost</span>
              </button>
            </div>

            {/* Copyable link input */}
            <div className="w-full flex items-center gap-2 pt-1">
              <input
                type="text"
                readOnly
                value={mobileUrl}
                className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-mono text-[var(--color-text-secondary)] truncate"
              />
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer shadow-xs shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-2">
            <button
              onClick={() => setShowSimulator(!showSimulator)}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>{showSimulator ? 'Hide Smartphone Simulator' : 'Launch Interactive Phone Simulator'}</span>
            </button>

            <a
              href={mobileUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2 px-4 rounded-xl border border-[var(--color-border)] hover:bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] font-semibold text-xs flex items-center justify-center gap-1.5 transition text-center"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Standalone in New Tab
            </a>
          </div>
        </div>

        {/* Right Side: Interactive Phone Simulator Frame */}
        {showSimulator && (
          <div className="p-6 bg-slate-950 flex flex-col items-center justify-center relative md:w-1/2 min-h-[580px]">
            <button 
              onClick={onClose} 
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer z-30"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-full flex items-center justify-center">
              <CitizenMobileCallView onClose={() => setShowSimulator(false)} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
