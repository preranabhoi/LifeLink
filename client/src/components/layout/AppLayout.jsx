import React, { useState, useEffect } from 'react';
import Navbar from '../common/Navbar';
import Footer from '../common/Footer';
import { checkHealth } from '../../services/api';

export const AppLayout = ({ children }) => {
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
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {React.cloneElement(children, { serverStatus, onRefreshHealth: fetchHealth, isCheckingHealth })}
      </main>
      <Footer />
    </div>
  );
};

export default AppLayout;
