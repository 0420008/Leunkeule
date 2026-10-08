import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
  variant?: 'light' | 'dark' | 'auto';
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
}) => {
  const imgSize = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9 sm:w-10 sm:h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  }[size];

  const textSize = {
    sm: 'text-base',
    md: 'text-lg sm:text-xl',
    lg: 'text-2xl sm:text-3xl',
    xl: 'text-3xl sm:text-4xl',
  }[size];

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src="/logo.png"
        alt="Logo Officiel Leunkeulé"
        className={`${imgSize} rounded-full object-contain shrink-0 shadow-sm border border-emerald-500/20 bg-white`}
      />
      {showText && (
        <div className="leading-tight">
          <span className={`font-extrabold tracking-tight text-slate-900 dark:text-white block ${textSize}`}>
            Leun<span className="text-emerald-600 dark:text-emerald-400">kelé</span>
          </span>
          <span className="text-[9px] sm:text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest block">
            Sénégal
          </span>
        </div>
      )}
    </div>
  );
};
