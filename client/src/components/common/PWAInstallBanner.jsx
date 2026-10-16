import React, { useState } from 'react';
import { Download, Smartphone, CheckCircle2, X, Share2, Sparkles } from 'lucide-react';
import Button from './Button';
import Card from './Card';
import { usePWA } from '../../hooks/usePWA';

export const PWAInstallBanner = ({
  title = 'Install LifeLink PWA App',
  description = 'Install on your phone home screen for instant 1-tap emergency access',
  compact = false,
  className = '',
}) => {
  const { isInstallable, installApp, isInstalled } = usePWA();
  const [showModal, setShowModal] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const handleInstallClick = async () => {
    if (isInstalled) {
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      return;
    }

    if (isInstallable) {
      try {
        const accepted = await installApp();
        if (accepted) {
          setShowToast(true);
          setTimeout(() => setShowToast(false), 3000);
          return;
        }
      } catch (e) {
        // Fallback to modal
      }
    }

    // Show modal instructions for Safari iOS, Android manual, Desktop
    setShowModal(true);
  };

  return (
    <>
      <Card
        className={`p-3.5 border-2 border-lifelink-200 bg-gradient-to-r from-teal-50 via-sky-50 to-emerald-50 shadow-xs ${className}`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-lifelink-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-lifelink-600/20">
              <Download className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight">
                  {title}
                </h3>
                {isInstalled && (
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-200 px-1.5 py-0.2 rounded-md">
                    Installed
                  </span>
                )}
              </div>
              {!compact && (
                <p className="text-[11px] text-slate-600 mt-0.5 truncate sm:whitespace-normal">
                  {description}
                </p>
              )}
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            icon={Download}
            onClick={handleInstallClick}
            className="bg-lifelink-600 hover:bg-lifelink-700 font-bold shrink-0 text-xs px-3 py-1.5 shadow-xs transition-transform active:scale-95"
          >
            {isInstalled ? 'App Ready' : 'Install PWA'}
          </Button>
        </div>
      </Card>

      {/* Already Installed Toast */}
      {showToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-emerald-700 text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
          <span>LifeLink is installed and ready on your device!</span>
        </div>
      )}

      {/* Manual Installation Instructions Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <Card className="max-w-sm w-full p-5 bg-white space-y-4 shadow-2xl border border-slate-200 rounded-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-lifelink-100 text-lifelink-600 flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">Install LifeLink</h3>
                  <p className="text-[11px] text-slate-500">Progressive Web App (PWA)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Install LifeLink directly onto your phone home screen for instant offline emergency records and quick camera scanning:
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <span>🤖 Android (Chrome / Brave / Edge)</span>
                </p>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Tap browser menu (<span className="font-bold text-slate-900">⋮</span>) at top-right &rarr; select <span className="font-bold text-lifelink-700">"Install app"</span> or <span className="font-bold text-lifelink-700">"Add to Home screen"</span>.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <span>🍎 iPhone &amp; iPad (Safari)</span>
                </p>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Tap the <span className="font-bold text-slate-900">Share</span> button (<Share2 className="w-3 h-3 inline text-lifelink-600" />) in the bottom toolbar &rarr; scroll down &rarr; tap <span className="font-bold text-lifelink-700">"Add to Home Screen"</span>.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <span>💻 Desktop (Chrome / Edge)</span>
                </p>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Click the install icon (<Download className="w-3 h-3 inline text-lifelink-600" />) directly in your browser address bar.
                </p>
              </div>
            </div>

            <Button
              variant="primary"
              fullWidth
              size="sm"
              onClick={() => setShowModal(false)}
              className="bg-lifelink-600 hover:bg-lifelink-700 font-bold"
            >
              Close
            </Button>
          </Card>
        </div>
      )}
    </>
  );
};

export default PWAInstallBanner;
