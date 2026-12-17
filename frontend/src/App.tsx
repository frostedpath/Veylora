import React, { useState, useEffect } from 'react';
import { useAppStore } from './store/appStore';
import { Sidebar, Topbar } from './components/layout/Layout';
import { LiveCallPage } from './pages/LiveCall';
import { OverviewPage } from './pages/Overview';
import { IncidentsPage } from './pages/Incidents';
import { AnalyticsPage } from './pages/Analytics';
import { AuditLedgerView } from './components/audit/AuditLedgerView';
import { CitizenMobileCallView } from './components/mobile/CitizenMobileCallView';

export const App: React.FC = () => {
  const { activeTab, setSessionId } = useAppStore();
  const [isMobileView, setIsMobileView] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('view') === 'mobile' || 
           window.location.pathname.startsWith('/mobile') || 
           window.location.hash === '#mobile';
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionParam = params.get('session');
    if (sessionParam) {
      setSessionId(sessionParam);
    }

    const handlePopState = () => {
      const p = new URLSearchParams(window.location.search);
      setIsMobileView(
        p.get('view') === 'mobile' || 
        window.location.pathname.startsWith('/mobile') || 
        window.location.hash === '#mobile'
      );
      const s = p.get('session');
      if (s) setSessionId(s);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [setSessionId]);

  if (isMobileView) {
    return (
      <div className="w-screen h-screen overflow-hidden bg-black flex items-center justify-center">
        <CitizenMobileCallView 
          isStandalone={true} 
          onClose={() => {
            const url = new URL(window.location.href);
            url.searchParams.delete('view');
            window.history.pushState({}, '', url.pathname + (url.search ? url.search : ''));
            setIsMobileView(false);
          }} 
        />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--color-bg)]">
      <Sidebar />
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'live' && <LiveCallPage />}
            {activeTab === 'incidents' && <IncidentsPage />}
            {activeTab === 'analytics' && <AnalyticsPage />}
            {activeTab === 'audit' && <AuditLedgerView />}
            {activeTab === 'overview' && <OverviewPage />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
