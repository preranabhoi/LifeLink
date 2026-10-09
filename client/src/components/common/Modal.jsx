import React from 'react';
import { X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import Button from './Button';

export const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  type = 'info', // 'info', 'success', 'warning'
  primaryAction,
  secondaryAction,
}) => {
  if (!isOpen) return null;

  const icons = {
    info: <Info className="w-6 h-6 text-lifelink-600" />,
    success: <CheckCircle2 className="w-6 h-6 text-emerald-600" />,
    warning: <AlertTriangle className="w-6 h-6 text-amber-600" />,
  };

  const bgStyles = {
    info: 'bg-lifelink-50',
    success: 'bg-emerald-50',
    warning: 'bg-amber-50',
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${bgStyles[type]}`}>
            {icons[type]}
          </div>
          <h3 className="text-lg font-bold text-slate-900 leading-tight">
            {title}
          </h3>
        </div>

        {/* Modal Body */}
        <div className="text-sm text-slate-600 mb-6 leading-relaxed">
          {children}
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          {secondaryAction && (
            <Button
              variant="outline"
              size="sm"
              onClick={secondaryAction.onClick || onClose}
            >
              {secondaryAction.label || 'Cancel'}
            </Button>
          )}
          {primaryAction && (
            <Button
              variant={primaryAction.variant || 'primary'}
              size="sm"
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled}
            >
              {primaryAction.label || 'Confirm'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Modal;
