import React, { useState, useEffect } from 'react';
import Navbar from '../common/Navbar';
import BottomNav from '../common/BottomNav';
import Footer from '../common/Footer';
import { checkHealth } from '../../services/api';

export const AppLayout = ({ children, hideFooter = false }) => {
  const [serverStatus, setServerStatus] = useState({ status: 'checking', data: null });
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);

  const fetchHealth = async () => {
    setIsCheckingHealth(true);
    try {
      const res = await checkHealth();
      setServerStatus({ status: 'online', data: res.data });
    } catch (err) {
      setServerStatus({ status: 'offline', data: null, error: err.message });
    } finally {
      setIsCheckingHealth(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        serverStatus={serverStatus}
        onRefreshHealth={fetchHealth}
        isCheckingHealth={isCheckingHealth}
      />
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24">
        {React.cloneElement(children, {
          serverStatus,
          onRefreshHealth: fetchHealth,
          isCheckingHealth,
        })}
      </main>
      {!hideFooter && <Footer />}
      <BottomNav />
    </div>
  );
};

export default AppLayout;
