import React from 'react';

interface ByteCleanLogoProps {
  variant?: 'full' | 'horizontal' | 'icon';
  theme?: 'dark' | 'light';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  className?: string;
}

export const ByteCleanMark: React.FC<{
  sizeClassName?: string;
  theme?: 'dark' | 'light';
}> = ({ sizeClassName = 'w-10 h-10', theme = 'dark' }) => {
  const navyFill = theme === 'light' ? '#38bdf8' : '#0f2e59';
  const greenFill = '#16a34a';

  return (
    <div className={`relative flex items-center justify-center shrink-0 ${sizeClassName}`}>
      <svg
        viewBox="0 0 400 360"
        className="w-full h-full drop-shadow-xs"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="markNavy" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={theme === 'light' ? '#60a5fa' : '#143c68'} />
            <stop offset="100%" stopColor={theme === 'light' ? '#2563eb' : '#0a2544'} />
          </linearGradient>
          <linearGradient id="markGreen" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset="100%" stopColor="#15803d" />
          </linearGradient>
        </defs>

        <g transform="translate(200, 185)">
          {/* Behind Orbit Arc */}
          <path
            d="M -115 -25 C -135 -40 -120 -80 -80 -85 C -20 -92 70 -75 125 -10"
            fill="none"
            stroke="url(#markGreen)"
            strokeWidth="18"
            strokeLinecap="round"
          />

          {/* Digital Data Bytes (Pixels) on Left */}
          <rect x="-170" y="-80" width="18" height="18" rx="3" fill="#22c55e" />
          <rect x="-145" y="-80" width="18" height="18" rx="3" fill="#16a34a" />
          <rect x="-170" y="-55" width="18" height="18" rx="3" fill="#15803d" />
          <rect x="-145" y="-55" width="18" height="18" rx="3" fill="#22c55e" />
          <rect x="-170" y="-30" width="18" height="18" rx="3" fill="#16a34a" />

          {/* Navy Waste Bin Body */}
          <g id="trashBin">
            {/* Lid Handle */}
            <rect x="-32" y="-120" width="64" height="14" rx="7" fill="url(#markNavy)" />
            {/* Lid Base */}
            <rect x="-85" y="-104" width="170" height="24" rx="8" fill="url(#markNavy)" />
            {/* Can Body */}
            <path
              d="M -72 -76 L -58 64 C -56 82 -40 96 -22 96 L 22 96 C 40 96 56 82 58 64 L 72 -76 Z"
              fill="url(#markNavy)"
            />
            {/* Vertical White Ribs/Slits */}
            <rect x="-42" y="-58" width="12" height="60" rx="6" fill="#ffffff" />
            <rect x="-6" y="-58" width="12" height="60" rx="6" fill="#ffffff" />
            <rect x="30" y="-58" width="12" height="60" rx="6" fill="#ffffff" />
          </g>

          {/* Front Orbit Loop */}
          <path
            d="M -125 15 C -110 65 -30 92 40 70 C 95 52 135 10 145 -35"
            fill="none"
            stroke="url(#markGreen)"
            strokeWidth="18"
            strokeLinecap="round"
          />

          {/* Location Pin */}
          <g transform="translate(132, -82)">
            <path
              d="M 0 -36 C -18 -36 -32 -22 -32 -4 C -32 16 0 44 0 44 C 0 44 32 16 32 -4 C 32 -22 18 -36 0 -36 Z"
              fill="url(#markGreen)"
            />
            <circle cx="0" cy="-6" r="11" fill="#ffffff" />
          </g>

          {/* Eco Leaf */}
          <g transform="translate(42, 60) rotate(-15)">
            <path
              d="M 0 0 C 45 -40 85 -20 90 25 C 90 60 50 75 0 70 C -10 40 -10 15 0 0 Z"
              fill="url(#markGreen)"
            />
            <path
              d="M 2 55 C 28 42 55 25 80 20"
              fill="none"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="1 1"
              opacity="0.9"
            />
          </g>
        </g>
      </svg>
    </div>
  );
};

export const ByteCleanLogo: React.FC<ByteCleanLogoProps> = ({
  variant = 'horizontal',
  theme = 'dark',
  size = 'md',
  showTagline = true,
  className = '',
}) => {
  const isLight = theme === 'light';

  // Size mapping
  const markSizes = {
    xs: 'w-7 h-7',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
    xl: 'w-24 h-24',
  };

  const textSizes = {
    xs: 'text-sm',
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl sm:text-3xl',
    xl: 'text-4xl sm:text-5xl',
  };

  const taglineSizes = {
    xs: 'text-[9px]',
    sm: 'text-[10px]',
    md: 'text-[11px]',
    lg: 'text-xs',
    xl: 'text-sm font-semibold tracking-widest',
  };

  if (variant === 'icon') {
    return <ByteCleanMark sizeClassName={markSizes[size]} theme={theme} />;
  }

  if (variant === 'full') {
    return (
      <div className={`flex flex-col items-center text-center select-none ${className}`}>
        <ByteCleanMark sizeClassName={markSizes[size]} theme={theme} />
        <div className="mt-3">
          <div className={`font-black tracking-tight ${textSizes[size]} leading-none flex items-center justify-center`}>
            <span className={isLight ? 'text-white' : 'text-[#0f2e59]'}>Byte</span>
            <span className="text-emerald-600">Clean</span>
          </div>
          {showTagline && (
            <p
              className={`mt-1.5 font-bold tracking-wider uppercase ${taglineSizes[size]} ${
                isLight ? 'text-emerald-300' : 'text-[#0f2e59]'
              }`}
            >
              Report. Track. Resolve.
            </p>
          )}
        </div>
      </div>
    );
  }

  // Default: 'horizontal'
  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <ByteCleanMark sizeClassName={markSizes[size]} theme={theme} />
      <div className="flex flex-col leading-tight">
        <div className={`font-black tracking-tight ${textSizes[size]} flex items-center`}>
          <span className={isLight ? 'text-white' : 'text-[#0f2e59]'}>Byte</span>
          <span className="text-emerald-600">Clean</span>
        </div>
        {showTagline && (
          <p
            className={`font-semibold tracking-wide ${taglineSizes[size]} ${
              isLight ? 'text-emerald-300' : 'text-[#0f2e59]'
            }`}
          >
            Report. Track. Resolve.
          </p>
        )}
      </div>
    </div>
  );
};

export default ByteCleanLogo;
