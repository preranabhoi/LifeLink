import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw, Download, ArrowUpCircle, Globe } from 'lucide-react';
import Navbar from '../common/Navbar';
import BottomNav from '../common/BottomNav';
import Footer from '../common/Footer';
import { checkHealth, checkDatabaseHealth, getBaseUrl } from '../../services/api';
import { usePWA } from '../../hooks/usePWA';

export const AppLayout = ({ children, hideFooter = false }) => {
  const { isOnline, updateAvailable, applyUpdate, isInstallable, installApp, isInstalled } = usePWA();

  const [serverStatus, setServerStatus] = useState({
    status: 'checking',
    data: null,
    db: null,
  });
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);

  const isDeployedEnv =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1';

  const isBaseUrlDefault = getBaseUrl() === '/api';

  const fetchHealth = async () => {
    setIsCheckingHealth(true);
    try {
      const [healthRes, dbRes] = await Promise.allSettled([
        checkHealth(),
        checkDatabaseHealth(),
      ]);

      const healthData = healthRes.status === 'fulfilled' ? healthRes.value.data : null;
      const dbData = dbRes.status === 'fulfilled' ? dbRes.value.data : null;

      if (healthData) {
        setServerStatus({
          status: 'online',
          data: healthData,
          db: dbData,
        });
      } else {
        setServerStatus({
          status: 'offline',
          data: null,
          db: null,
          error: healthRes.reason?.message || 'Server unreachable',
        });
      }
    } catch (err) {
      setServerStatus({
        status: 'offline',
        data: null,
        db: null,
        error: err.message,
      });
    } finally {
      setIsCheckingHealth(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-lifelink-500 selection:text-white">
      {/* 1. Offline Notification Banner */}
      {!isOnline && (
        <div className="bg-amber-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 shadow-sm sticky top-0 z-50 animate-fadeIn">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>You are currently offline. Emergency verification and profile saves require an active connection.</span>
        </div>
      )}

      {/* 2. PWA Update Notification Banner */}
      {updateAvailable && (
        <div className="bg-lifelink-700 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between gap-3 shadow-md sticky top-0 z-50">
          <div className="flex items-center gap-2">
            <ArrowUpCircle className="w-4 h-4 text-sky-300 shrink-0" />
            <span>A new version of LifeLink is available!</span>
          </div>
          <button
            onClick={applyUpdate}
            className="px-2.5 py-1 bg-white text-lifelink-800 rounded-lg font-bold text-[11px] hover:bg-sky-50 transition-colors shadow-xs"
          >
            Update Now
          </button>
        </div>
      )}

      {/* 3. Deployed Environment Notice (Missing Backend URL or Sleeping Server) */}
      {isDeployedEnv && (isBaseUrlDefault || serverStatus.status === 'offline') && (
        <div className="bg-slate-900 text-white px-4 py-2 text-xs font-medium flex items-center justify-between gap-3 shadow-md sticky top-0 z-40 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-teal-400 shrink-0 animate-pulse" />
            <span className="text-slate-200">
              {isBaseUrlDefault
                ? 'Backend URL not set for this deployment. Please connect your Render server to enable register and login.'
                : 'Connecting to Render backend server (free tier takes ~30-50s to wake up from sleep)...'}
            </span>
          </div>
          <button
            onClick={() => {
              const btn = document.getElementById('btn-backend-settings');
              if (btn) btn.click();
            }}
            className="px-2.5 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded-lg font-bold text-[11px] transition-colors shrink-0 shadow-xs cursor-pointer"
          >
            {isBaseUrlDefault ? 'Connect Server' : 'Check Status'}
          </button>
        </div>
      )}

      <Navbar
        serverStatus={serverStatus}
        onRefreshHealth={fetchHealth}
        isCheckingHealth={isCheckingHealth}
        isInstallable={isInstallable && !isInstalled}
        onInstallApp={installApp}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 pb-24 safe-bottom">
        {React.cloneElement(children, {
          serverStatus,
          onRefreshHealth: fetchHealth,
          isCheckingHealth,
          isOnline,
          isInstallable,
          installApp,
          isInstalled,
        })}
      </main>

      {!hideFooter && <Footer />}
      <BottomNav />
    </div>
  );
};

export default AppLayout;
