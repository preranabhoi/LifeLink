import React from 'react';

export const Card = ({
  children,
  className = '',
  hoverEffect = false,
  bordered = true,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`
        bg-white rounded-2xl
        ${bordered ? 'border border-slate-100' : ''}
        ${hoverEffect ? 'hover:shadow-card-hover transition-all duration-300' : 'shadow-card-subtle'}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
};

export default Card;
