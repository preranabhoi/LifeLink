import React from 'react';
import { ShieldCheck, Heart } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="mt-16 border-t border-slate-200/80 bg-white py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <ShieldCheck className="w-4 h-4 text-lifelink-600" />
          <span className="font-semibold text-slate-900">LifeLink</span>
          <span>•</span>
          <span>Built by Team <strong>LifeSync</strong></span>
        </div>
        <div className="text-xs text-slate-500">
          Foundation Stage • Android Phone Demonstration System
        </div>
      </div>
    </footer>
  );
};

export default Footer;
