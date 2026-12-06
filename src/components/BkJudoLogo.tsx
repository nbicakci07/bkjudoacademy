import React from 'react';

interface BkJudoLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
}

export const BkJudoLogo: React.FC<BkJudoLogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
}) => {
  const sizeDimensions = {
    sm: { box: 'w-8 h-8', title: 'text-xs sm:text-sm', sub: 'text-[9px]' },
    md: { box: 'w-10 h-10 sm:w-11 sm:h-11', title: 'text-sm sm:text-base', sub: 'text-[10px] sm:text-[11px]' },
    lg: { box: 'w-14 h-14 sm:w-16 sm:h-16', title: 'text-lg sm:text-xl', sub: 'text-xs' },
    xl: { box: 'w-20 h-20 sm:w-24 sm:h-24', title: 'text-2xl sm:text-3xl', sub: 'text-sm' },
  };

  const currentSize = sizeDimensions[size];

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Original Büşra Katipoğlu Judo Academy Logo Emblem */}
      <div
        className={`${currentSize.box} rounded-full bg-white p-0.5 shadow-md shadow-slate-900/10 border border-slate-200 dark:border-slate-800 shrink-0 flex items-center justify-center overflow-hidden relative group`}
        title="Büşra Katipoğlu Judo Academy"
      >
        <img
          src="/logo.png"
          alt="Büşra Katipoğlu Judo Academy 2020 Logo"
          className="w-full h-full object-contain rounded-full bg-white"
          referrerPolicy="no-referrer"
        />
      </div>

      {showText && (
        <div className="flex flex-col items-center justify-center min-w-0 text-center">
          <span className={`font-black tracking-tight text-white ${currentSize.title} whitespace-nowrap`}>
            BUSRA KATIPOGLU
          </span>
          <span className={`font-semibold text-white tracking-wider uppercase mt-0.5 ${currentSize.sub} whitespace-nowrap`}>
            Judo Academy
          </span>
        </div>
      )}
    </div>
  );
};

