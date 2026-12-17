import React, { useState, useEffect } from 'react';
import { useAppStore } from '../../store/appStore';
import {
  Shield,
  PhoneCall,
  History,
  Moon,
  Sun,
  Radio,
  AlertTriangle,
  BarChart3,
  Cpu,
  ChevronDown,
  Smartphone
} from 'lucide-react';
import { MobilePairingModal } from '../mobile/MobilePairingModal';


// ── Sidebar ───────────────────────────────────────────────────────────────────

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab } = useAppStore();
  const [incidentCounts, setIncidentCounts] = useState<{ all: number; critical: number; suspicious: number; gate: number }>({
    all: 0, critical: 0, suspicious: 0, gate: 0
  });

  // Fetch live incident counts for badges
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/incidents');
        if (!res.ok) return;
        const data: any[] = await res.json();
        setIncidentCounts({
          all:        data.length,
          critical:   data.filter(e => e.risk_state === 'CRITICAL').length,
          suspicious: data.filter(e => e.risk_state === 'SUSPICIOUS').length,
          gate:       data.filter(e => e.event_type === 'HUMAN_AUTHORIZATION_GATE').length,
        });
      } catch { /* ignore */ }
    };
    load();
    const interval = setInterval(load, 8000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: 'live',      label: 'Live Call',           icon: PhoneCall,    badge: null },
    { id: 'incidents', label: 'Incidents & Alerts',  icon: AlertTriangle, badge: incidentCounts.all > 0 ? incidentCounts.all : null },
    { id: 'analytics', label: 'Model Benchmarks',    icon: BarChart3,    badge: null },
    { id: 'audit',     label: 'Audit Ledger',         icon: History,      badge: null },
    { id: 'overview',  label: 'System Architecture', icon: Shield,       badge: null },
  ];

  return (
    <aside className="w-64 border-r border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col justify-between p-4 h-screen select-none shrink-0">
      <div>
        {/* Logo */}
        <div className="flex items-center gap-3 px-2 py-4 mb-6 border-b border-[var(--color-border)]">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight tracking-tight text-[var(--color-text-primary)]">VEYLORA</h1>
            <p className="text-xs text-[var(--color-text-secondary)] font-medium">Voice Fraud Firewall</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="space-y-1">
          {navItems.map(({ id, label, icon: Icon, badge }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id as any)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[var(--color-accent)] text-white shadow-md shadow-blue-500/20'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1 text-left">{label}</span>
                {badge != null && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums min-w-[20px] text-center ${
                    isActive ? 'bg-white/20 text-white' : 'bg-rose-500/15 text-rose-500 border border-rose-500/20'
                  }`}>
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="border-t border-[var(--color-border)] pt-4 px-2 space-y-3">
        {/* Live incident mini-stats */}
        {incidentCounts.all > 0 && (
          <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
            <div className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
              <div className="font-bold text-rose-500 font-mono">{incidentCounts.critical}</div>
              <div className="text-rose-400/70">CRIT</div>
            </div>
            <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <div className="font-bold text-amber-500 font-mono">{incidentCounts.suspicious}</div>
              <div className="text-amber-400/70">SUSP</div>
            </div>
            <div className="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <div className="font-bold text-blue-500 font-mono">{incidentCounts.gate}</div>
              <div className="text-blue-400/70">GATE</div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
          <span className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
            VAD &amp; ASR Engine
          </span>
          <span className="text-emerald-500 font-semibold">Active</span>
        </div>
        <div className="p-2.5 rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-xs text-[var(--color-text-secondary)]">
          <div className="font-medium text-[var(--color-text-primary)]">SIH Problem 26104</div>
          <div className="truncate">AICTE Cyber Security Cell</div>
        </div>
      </div>
    </aside>
  );
};

// ── Topbar ────────────────────────────────────────────────────────────────────

export const Topbar: React.FC = () => {
  const { 
    theme, 
    toggleTheme, 
    isConnected, 
    evaluation, 
    setTechnicalDrawerOpen, 
    currentOperator,
    setCurrentOperator,
    availableOperators
  } = useAppStore();

  const [operatorDropdownOpen, setOperatorDropdownOpen] = useState(false);
  const [mobilePairingOpen, setMobilePairingOpen] = useState(false);

  return (
    <header className="h-16 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-6 flex items-center justify-between shrink-0 relative">

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
          REAL-TIME INSPECTION
        </div>


        {evaluation?.degraded && (
          <div className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
            {evaluation.degraded_message}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* ── PRD §26 Multi-Tenant SOC Operator RBAC Switcher ── */}
        <div className="relative">
          <button
            onClick={() => setOperatorDropdownOpen(!operatorDropdownOpen)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--color-surface-alt)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-primary)] transition-all cursor-pointer shadow-xs"
            title="Switch SOC Operator Profile"
          >
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white ${
              currentOperator.role === 'SOC_SUPERVISOR'
                ? 'bg-gradient-to-tr from-amber-500 to-orange-500 ring-1 ring-amber-400/50'
                : currentOperator.role === 'L2_INVESTIGATOR'
                ? 'bg-gradient-to-tr from-purple-600 to-indigo-600 ring-1 ring-purple-400/50'
                : 'bg-gradient-to-tr from-sky-500 to-blue-600 ring-1 ring-sky-400/50'
            }`}>
              {currentOperator.avatar_initials}
            </div>
            <div className="text-left hidden sm:block">
              <span className="font-semibold block leading-none">{currentOperator.name}</span>
              <span className={`text-[9px] font-bold leading-none ${
                currentOperator.role === 'SOC_SUPERVISOR'
                  ? 'text-amber-500'
                  : currentOperator.role === 'L2_INVESTIGATOR'
                  ? 'text-purple-400'
                  : 'text-sky-400'
              }`}>
                {currentOperator.badge}
              </span>
            </div>
            <ChevronDown className="w-3 h-3 text-[var(--color-text-secondary)] opacity-70" />
          </button>

          {/* Operator Dropdown */}
          {operatorDropdownOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-2 py-1.5 border-b border-[var(--color-border)] mb-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)] flex items-center justify-between">
                  <span>SOC RBAC Operator Switcher</span>
                  <span className="text-[9px] bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded border border-blue-500/20">RBAC</span>
                </div>
                <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">Select active session clearance tier</p>
              </div>

              <div className="space-y-1">
                {availableOperators.map((op) => {
                  const isSelected = op.id === currentOperator.id;
                  return (
                    <button
                      key={op.id}
                      onClick={() => {
                        setCurrentOperator(op);
                        setOperatorDropdownOpen(false);
                      }}
                      className={`w-full text-left p-2 rounded-lg text-xs transition-all flex items-start gap-2.5 cursor-pointer ${
                        isSelected
                          ? 'bg-blue-500/15 border border-blue-500/30 text-[var(--color-text-primary)]'
                          : 'hover:bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 ${
                        op.role === 'SOC_SUPERVISOR'
                          ? 'bg-gradient-to-tr from-amber-500 to-orange-500'
                          : op.role === 'L2_INVESTIGATOR'
                          ? 'bg-gradient-to-tr from-purple-600 to-indigo-600'
                          : 'bg-gradient-to-tr from-sky-500 to-blue-600'
                      }`}>
                        {op.avatar_initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-[var(--color-text-primary)] truncate">{op.name}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                            op.role === 'SOC_SUPERVISOR'
                              ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
                              : op.role === 'L2_INVESTIGATOR'
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                              : 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                          }`}>
                            {op.role === 'SOC_SUPERVISOR' ? 'SUPERVISOR' : op.role === 'L2_INVESTIGATOR' ? 'L2 FORENSIC' : 'L1 TRIAGE'}
                          </span>
                        </div>
                        <p className="text-[10px] text-[var(--color-text-secondary)] truncate">{op.department}</p>
                        <p className="text-[9px] font-mono text-emerald-400/90 mt-0.5">{op.clearance_level}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── PRD Roadmap #5: Mobile Demo Button ── */}
        <button
          onClick={() => setMobilePairingOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 text-xs font-bold transition-all cursor-pointer shadow-xs"
          title="Open Citizen Mobile Screen QR Pairing & Phone Simulator"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Mobile Demo</span>
        </button>


        <button
          onClick={() => setTechnicalDrawerOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-surface-alt)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-primary)] transition-all cursor-pointer shadow-xs"
        >
          <Cpu className="w-3.5 h-3.5 text-blue-500" />
          <span>Diagnostics</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] px-2">
          <div className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          {isConnected ? 'WebSocket Online' : 'Engine Ready'}
        </div>

        <button
          onClick={toggleTheme}
          aria-label="Toggle Theme"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="p-2 rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
        </button>
      </div>

      {/* ── Mobile Pairing & Simulator Modal ── */}
      {mobilePairingOpen && (
        <MobilePairingModal onClose={() => setMobilePairingOpen(false)} />
      )}
    </header>
  );
};
