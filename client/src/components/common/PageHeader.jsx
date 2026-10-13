import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const PageHeader = ({
  title,
  subtitle,
  onBack,
  showBack = true,
  backTo,
  rightAction,
  className = '',
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  return (
    <div
      className={`bg-lifelink-600 text-white px-4 py-3.5 -mx-3 sm:mx-0 sm:rounded-2xl shadow-sm flex items-center justify-between mb-4 ${className}`}
    >
      <div className="flex items-center gap-3">
        {showBack && (
          <button
            onClick={handleBack}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white hover:bg-white/20 transition-colors shrink-0"
            title="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-white leading-snug">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[11px] text-sky-100 font-medium">{subtitle}</p>
          )}
        </div>
      </div>

      {rightAction && <div>{rightAction}</div>}
    </div>
  );
};

export default PageHeader;
