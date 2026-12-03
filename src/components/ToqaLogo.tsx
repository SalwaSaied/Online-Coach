import React from 'react';

interface ToqaLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ToqaLogo: React.FC<ToqaLogoProps> = ({ size = 'md', className = '' }) => {
  const dims =
    size === 'sm' ? 'w-12 h-12' : size === 'lg' ? 'w-28 h-28' : 'w-16 h-16';

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full bg-white border border-[#F0E2E5] dark:border-[#3A313E] overflow-hidden shadow-xs shrink-0 ${dims} ${className}`}
    >
      <img
        src="/assets/aistudio/logo_08ad34cc.jpg"
        alt="TOQA Online Coach"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center scale-[1.46] contrast-[1.06]"
      />
    </div>
  );
};
