import React from 'react';

const HEARTS = [
  { animClass: 'animate-float-chaotic-1', top: '15%', left: '-20%', size: '70vw', max: '280px', strokeWidth: 1 },
  { animClass: 'animate-float-chaotic-2', top: '55%', left: '80%', size: '50vw', max: '200px', strokeWidth: 1.2 },
  { animClass: 'animate-float-chaotic-3', top: '75%', left: '15%', size: '38vw', max: '150px', strokeWidth: 1.5 },
  { animClass: 'animate-float-chaotic-4', top: '30%', left: '45%', size: '28vw', max: '110px', strokeWidth: 1.5 },
  { animClass: 'animate-float-chaotic-5', top: '68%', left: '-5%', size: '20vw', max: '80px', strokeWidth: 1.8 },
  { animClass: 'animate-float-chaotic-6', top: '5%', left: '75%', size: '15vw', max: '60px', strokeWidth: 2 },
];

const GlassHeartsBackground = () => {
  return (
    <div
      className="fixed inset-0 pointer-events-none z-[1] overflow-hidden select-none"
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      <svg width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <linearGradient id="heart-glass-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.24)" />
            <stop offset="45%" stopColor="rgba(255, 255, 255, 0.05)" />
            <stop offset="100%" stopColor="rgba(255, 255, 255, 0.14)" />
          </linearGradient>
        </defs>
      </svg>

      {HEARTS.map((heart, idx) => (
        <div
          key={idx}
          className={`absolute ${heart.animClass}`}
          style={{
            top: heart.top,
            left: heart.left,
            width: heart.size,
            height: heart.size,
            maxWidth: heart.max,
            maxHeight: heart.max,
          }}
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <path
              d="M 50, 88.5 C 48.3, 88.5, 2, 54.6, 2, 34.5 C 2, 18.2, 14.8, 5, 30.5, 5 C 39.6, 5, 46.2, 10.3, 50, 14.8 C 53.8, 10.3, 60.4, 5, 69.5, 5 C 85.2, 5, 98, 18.2, 98, 34.5 C 98, 54.6, 51.7, 88.5, 50, 88.5 Z"
              fill="url(#heart-glass-gradient)"
              stroke="rgba(255, 255, 255, 0.3)"
              strokeWidth={heart.strokeWidth}
            />
            <path
              d="M 16, 32 C 14, 22, 22, 12, 34, 12"
              stroke="rgba(255, 255, 255, 0.42)"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </div>
      ))}
    </div>
  );
};

export default React.memo(GlassHeartsBackground);
