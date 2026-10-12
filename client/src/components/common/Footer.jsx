import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Heart, Lock, History } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="mt-12 border-t border-slate-200/80 bg-white py-6">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-2 text-slate-600">
          <ShieldCheck className="w-4 h-4 text-lifelink-600" />
          <span className="font-bold text-slate-900">LifeLink</span>
          <span>•</span>
          <span>Built by Team <strong>LifeSync</strong></span>
        </div>

        <div className="flex items-center gap-4 text-slate-500">
          <Link to="/privacy" className="hover:text-lifelink-700 transition-colors flex items-center gap-1 font-medium">
            <Lock className="w-3.5 h-3.5 text-lifelink-600" />
            Privacy &amp; Security
          </Link>
          <span className="text-slate-300">•</span>
          <Link to="/audit-trail" className="hover:text-lifelink-700 transition-colors flex items-center gap-1 font-medium">
            <History className="w-3.5 h-3.5 text-lifelink-600" />
            Audit Trail
          </Link>
        </div>

        <div className="text-[11px] text-slate-400">
          Mobile-First PWA • Standalone Installable
        </div>
      </div>
    </footer>
  );
};

export default Footer;
