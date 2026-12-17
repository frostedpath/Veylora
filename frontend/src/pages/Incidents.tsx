import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  AlertTriangle, 
  ShieldCheck, 
  Filter, 
  Clock, 
  Search, 
  Lock, 
  RefreshCw,
  ChevronRight
} from 'lucide-react';
import type { AuditEvent } from '../types/risk';
import { IncidentDetailModal } from '../components/audit/IncidentDetailModal';

export const IncidentsPage: React.FC = () => {
  const [incidents, setIncidents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'CRITICAL' | 'SUSPICIOUS' | 'GATE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIncident, setSelectedIncident] = useState<AuditEvent | null>(null);

  const fetchIncidents = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/incidents');
      if (res.ok) {
        const data = await res.json();
        setIncidents(data);
      }
    } catch (err) {
      console.error('Failed to load incidents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  const filteredIncidents = incidents.filter((inc) => {
    if (filter === 'CRITICAL' && inc.risk_state !== 'CRITICAL') return false;
    if (filter === 'SUSPICIOUS' && inc.risk_state !== 'SUSPICIOUS') return false;
    if (filter === 'GATE' && inc.event_type !== 'HUMAN_AUTHORIZATION_GATE') return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchId = inc.event_id.toLowerCase().includes(query) || inc.session_id.toLowerCase().includes(query);
      const matchReason = inc.reasons.some(r => r.toLowerCase().includes(query));
      return matchId || matchReason;
    }
    return true;
  });

  return (
    <>
      {selectedIncident && (
        <IncidentDetailModal
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
        />
      )}

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--color-text-primary)]">Security Incidents &amp; Alerts</h2>
            <p className="text-xs text-[var(--color-text-secondary)] mt-1">
              Historical audit log — click any row to open forensic investigation modal
            </p>
          </div>

          <button
            onClick={fetchIncidents}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-alt)] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* KPI Metrics Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
            <span className="text-[10px] font-semibold text-[var(--color-text-secondary)] uppercase">Total Incidents</span>
            <div className="text-xl font-bold font-mono text-[var(--color-text-primary)] mt-0.5">{incidents.length}</div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
            <span className="text-[10px] font-semibold text-rose-500 uppercase">Critical Threats</span>
            <div className="text-xl font-bold font-mono text-rose-500 mt-0.5">
              {incidents.filter(i => i.risk_state === 'CRITICAL').length}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
            <span className="text-[10px] font-semibold text-amber-500 uppercase">Suspicious Alerts</span>
            <div className="text-xl font-bold font-mono text-amber-500 mt-0.5">
              {incidents.filter(i => i.risk_state === 'SUSPICIOUS').length}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
            <span className="text-[10px] font-semibold text-blue-500 uppercase">Human Authorization</span>
            <div className="text-xl font-bold font-mono text-blue-500 mt-0.5">
              {incidents.filter(i => i.event_type === 'HUMAN_AUTHORIZATION_GATE').length}
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] flex flex-col md:flex-row gap-3 justify-between items-center">
          <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto">
            <Filter className="w-3.5 h-3.5 text-[var(--color-text-secondary)] mr-1 shrink-0" />
            {(['ALL', 'CRITICAL', 'SUSPICIOUS', 'GATE'] as const).map((tab) => {
              const count = tab === 'ALL' 
                ? incidents.length 
                : tab === 'CRITICAL' 
                  ? incidents.filter(i => i.risk_state === 'CRITICAL').length
                  : tab === 'SUSPICIOUS'
                    ? incidents.filter(i => i.risk_state === 'SUSPICIOUS').length
                    : incidents.filter(i => i.event_type === 'HUMAN_AUTHORIZATION_GATE').length;
              return (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 shrink-0 ${
                    filter === tab
                      ? 'bg-[var(--color-accent)] text-white shadow-sm'
                      : 'bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <span>{tab === 'GATE' ? 'Human Gate' : tab}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    filter === tab 
                      ? 'bg-white/25 text-white' 
                      : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--color-text-secondary)]" />
            <input
              type="text"
              placeholder="Search by ID or reason..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[var(--color-text-primary)] focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Incidents Table */}
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
          {filteredIncidents.length === 0 ? (
            <div className="p-12 text-center text-sm text-[var(--color-text-secondary)]">
              <ShieldCheck className="w-10 h-10 text-emerald-500/50 mx-auto mb-3" />
              <p className="font-medium text-[var(--color-text-primary)]">No incidents found</p>
              <p className="text-xs mt-1">Run Scenario B, C, or D in the Live Call console to generate elevated security events.</p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {filteredIncidents.map((inc) => {
                const isCritical = inc.risk_state === 'CRITICAL';
                const isSuspicious = inc.risk_state === 'SUSPICIOUS';
                const dateStr = new Date(inc.timestamp * 1000).toLocaleTimeString();

                return (
                  <div
                    key={inc.event_id}
                    onClick={() => setSelectedIncident(inc)}
                    className="p-4 hover:bg-[var(--color-surface-alt)] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer group"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        isCritical ? 'bg-rose-500/10 text-rose-500' : isSuspicious ? 'bg-amber-500/10 text-amber-500' : 'bg-blue-500/10 text-blue-500'
                      }`}>
                        {isCritical ? <ShieldAlert className="w-4 h-4" /> : isSuspicious ? <AlertTriangle className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-[var(--color-text-primary)]">{inc.event_id}</span>
                          <span className="text-xs text-[var(--color-text-secondary)]">/</span>
                          <span className="font-mono text-xs text-[var(--color-text-secondary)]">{inc.session_id}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            isCritical ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                          }`}>
                            {inc.risk_state} ({inc.risk_score})
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[var(--color-text-secondary)]">
                            {inc.policy_recommendation}
                          </span>
                        </div>

                        <div className="mt-1.5 text-xs text-[var(--color-text-secondary)] space-y-0.5">
                          {inc.reasons.slice(0, 2).map((r, i) => (
                            <div key={i} className="flex items-center gap-1.5">
                              <span className="w-1 h-1 rounded-full bg-blue-500 shrink-0" />
                              <span>{r}</span>
                            </div>
                          ))}
                          {inc.reasons.length > 2 && (
                            <p className="text-[11px] text-blue-400 pl-2.5">+{inc.reasons.length - 2} more signals...</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-mono text-[var(--color-text-secondary)] shrink-0 self-end md:self-center">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {dateStr}
                      </span>
                      <span className="truncate max-w-[120px] text-[11px]" title={inc.current_hash}>
                        hash:{inc.current_hash.slice(0, 8)}...
                      </span>
                      <ChevronRight className="w-4 h-4 text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
