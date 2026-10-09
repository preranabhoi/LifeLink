import React, { useState } from 'react';
import { Smartphone, Monitor, Wifi, Battery, Signal } from 'lucide-react';

export const MobileFrame = ({ children, title = 'LifeLink' }) => {
  const [isPhoneMode, setIsPhoneMode] = useState(true);

  return (
    <div className="flex flex-col items-center">
      {/* Device View Toggle Header */}
      <div className="mb-4 inline-flex items-center gap-2 p-1.5 bg-slate-200/80 rounded-full text-xs font-semibold">
        <button
          onClick={() => setIsPhoneMode(true)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all ${
            isPhoneMode
              ? 'bg-white text-lifelink-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          Android Phone View
        </button>
        <button
          onClick={() => setIsPhoneMode(false)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all ${
            !isPhoneMode
              ? 'bg-white text-lifelink-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Monitor className="w-3.5 h-3.5" />
          Full Width View
        </button>
      </div>

      {/* Container rendering based on view mode */}
      {isPhoneMode ? (
        <div className="relative w-full max-w-[390px] h-[780px] bg-slate-950 rounded-[48px] p-3 shadow-phone-frame ring-1 ring-slate-800/20">
          {/* Top Notch / Camera & Speaker cutout */}
          <div className="absolute top-5 left-1/2 -translate-x-1/2 w-28 h-4 bg-slate-950 rounded-full flex items-center justify-center z-30">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-800" />
          </div>

          {/* Inner Phone Screen */}
          <div className="relative w-full h-full bg-slate-50 rounded-[38px] overflow-hidden flex flex-col border border-slate-200/40">
            {/* Status Bar */}
            <div className="w-full h-8 px-6 pt-1 flex items-center justify-between text-[11px] font-semibold text-slate-800 z-20 select-none bg-slate-50/80 backdrop-blur-sm">
              <span>9:41</span>
              <div className="flex items-center gap-1.5 text-slate-700">
                <Signal className="w-3 h-3" />
                <Wifi className="w-3 h-3" />
                <Battery className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Scrollable Screen Content */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden">
              {children}
            </div>

            {/* Android Navigation Bar Bar */}
            <div className="w-full h-4 flex items-center justify-center pb-1 bg-slate-50/80">
              <div className="w-28 h-1 rounded-full bg-slate-400/80" />
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-5xl bg-white rounded-2xl shadow-card-subtle border border-slate-200 p-6">
          {children}
        </div>
      )}
    </div>
  );
};

export default MobileFrame;
