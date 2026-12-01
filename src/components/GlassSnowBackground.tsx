import React from 'react';

const SnowflakeSvg: React.FC<{ strokeWidth?: number; gradientId: string }> = ({
  strokeWidth = 2.4,
  gradientId,
}) => (
  <svg viewBox="0 0 100 100" className="w-full h-full">
    <polygon
      points="50,4 90,27 90,73 50,96 10,73 10,27"
      fill={`url(#${gradientId})`}
      stroke="rgba(255, 255, 255, 0.38)"
      strokeWidth="1.2"
    />
    {[0, 60, 120].map((angle) => (
      <g key={angle} transform={`rotate(${angle} 50 50)`}>
        <line
          x1="50"
          y1="14"
          x2="50"
          y2="86"
          stroke="rgba(255, 255, 255, 0.55)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <polyline
          points="42,24 50,32 58,24"
          fill="none"
          stroke="rgba(255, 255, 255, 0.5)"
          strokeWidth={strokeWidth * 0.85}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points="42,76 50,68 58,76"
          fill="none"
          stroke="rgba(255, 255, 255, 0.5)"
          strokeWidth={strokeWidth * 0.85}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    ))}
    <circle cx="50" cy="50" r="4.5" fill="rgba(255, 255, 255, 0.5)" />
  </svg>
);

const SNOW_CRYSTALS = [
  {
    animClass: 'animate-float-chaotic-2',
    top: '8%',
    left: '70%',
    size: '56vw',
    maxSize: '220px',
    strokeWidth: 2.2,
  },
  {
    animClass: 'animate-float-chaotic-5',
    top: '62%',
    left: '-10%',
    size: '46vw',
    maxSize: '185px',
    strokeWidth: 2.4,
  },
  {
    animClass: 'animate-float-chaotic-1',
    top: '32%',
    left: '12%',
    size: '34vw',
    maxSize: '125px',
    strokeWidth: 2.6,
  },
  {
    animClass: 'animate-float-chaotic-4',
    top: '80%',
    left: '65%',
    size: '24vw',
    maxSize: '96px',
    strokeWidth: 2.8,
  },
];

const GlassSnowBackground = () => {
  return (
    <div
      className="fixed inset-0 pointer-events-none z-[2] overflow-hidden select-none"
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      <svg width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <linearGradient id="snow-glass-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.28)" />
            <stop offset="50%" stopColor="rgba(224, 242, 254, 0.10)" />
            <stop offset="100%" stopColor="rgba(255, 255, 255, 0.20)" />
          </linearGradient>
        </defs>
      </svg>

      {SNOW_CRYSTALS.map((crystal, idx) => (
        <div
          key={idx}
          className={`absolute ${crystal.animClass}`}
          style={{
            top: crystal.top,
            left: crystal.left,
            width: crystal.size,
            height: crystal.size,
            maxWidth: crystal.maxSize,
            maxHeight: crystal.maxSize,
          }}
        >
          <SnowflakeSvg strokeWidth={crystal.strokeWidth} gradientId="snow-glass-gradient" />
        </div>
      ))}
    </div>
  );
};

export default React.memo(GlassSnowBackground);
