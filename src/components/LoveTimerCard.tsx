import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Heart } from 'lucide-react';
import { Lang, translations, t } from '@/content/translations';

interface LoveTimerCardProps {
  lang: Lang;
  onEnterSecret: () => void;
}

const START_TIMESTAMP = new Date('2026-07-07T23:30:00').getTime();

function computeTimeDiff() {
  const diffMs = Date.now() - START_TIMESTAMP;
  if (diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  return {
    days: Math.floor(diffMs / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    minutes: Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((diffMs % (1000 * 60)) / 1000),
  };
}

const LoveTimerCard: React.FC<LoveTimerCardProps> = ({ lang, onEnterSecret }) => {
  const tr = translations.home.dayCounter;
  const [timeDiff, setTimeDiff] = useState(computeTimeDiff);

  useEffect(() => {
    const update = () => setTimeDiff(computeTimeDiff());
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      onClick={onEnterSecret}
      title={lang === 'ru' ? 'Нажми, чтобы открыть секретную страницу' : 'Click to open Secret page'}
      className="mb-8 cursor-pointer group animate-in fade-in slide-in-from-bottom-6 duration-700 ease-out"
      style={{ animationDelay: '850ms', animationFillMode: 'both' }}
    >
      <Card className="border-[3px] border-border bg-gradient-to-br from-red-500/5 via-rose-500/5 to-pink-500/10 dark:from-red-500/10 dark:via-rose-500/10 dark:to-pink-500/20 shadow-md hover:shadow-xl hover:border-red-500/40 transition-all duration-300 rounded-3xl overflow-hidden relative group active:scale-[0.99]">
        <div className="absolute top-4 right-4 text-red-500/20 group-hover:scale-125 group-hover:rotate-12 transition-transform duration-500 pointer-events-none">
          <Heart size={90} className="fill-red-500/10" />
        </div>

        <CardContent className="p-6 sm:p-8 flex flex-col items-center text-center relative z-10">
          <span className="inline-flex items-center justify-center p-3 rounded-2xl bg-red-500/10 text-red-500 mb-3 animate-pulse group-hover:scale-110 transition-transform">
            <Heart size={26} className="fill-red-500" />
          </span>
          <p className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-1">
            {t(tr.title, lang)}
          </p>
          <h2 className="text-sm font-bold text-foreground opacity-80 mb-3">
            {t(tr.subtitle, lang)}
          </h2>

          <div className="grid grid-cols-4 gap-2 sm:gap-4 max-w-sm w-full mt-2">
            <div className="flex flex-col items-center p-2 sm:p-2.5 rounded-2xl bg-card/90 border-[3px] border-border shadow-sm group-hover:border-red-500/30 transition-colors">
              <span className="text-xl sm:text-2xl font-black text-primary leading-tight">
                {timeDiff.days}
              </span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mt-0.5">
                {t(tr.days, lang)}
              </span>
            </div>
            <div className="flex flex-col items-center p-2 sm:p-2.5 rounded-2xl bg-card/90 border-[3px] border-border shadow-sm group-hover:border-red-500/30 transition-colors">
              <span className="text-xl sm:text-2xl font-black text-foreground leading-tight">
                {String(timeDiff.hours).padStart(2, '0')}
              </span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mt-0.5">
                {t(tr.hours, lang)}
              </span>
            </div>
            <div className="flex flex-col items-center p-2 sm:p-2.5 rounded-2xl bg-card/90 border-[3px] border-border shadow-sm group-hover:border-red-500/30 transition-colors">
              <span className="text-xl sm:text-2xl font-black text-foreground leading-tight">
                {String(timeDiff.minutes).padStart(2, '0')}
              </span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mt-0.5">
                {t(tr.minutes, lang)}
              </span>
            </div>
            <div className="flex flex-col items-center p-2 sm:p-2.5 rounded-2xl bg-card/90 border-[3px] border-border shadow-sm group-hover:border-red-500/30 transition-colors">
              <span className="text-xl sm:text-2xl font-black text-foreground leading-tight">
                {String(timeDiff.seconds).padStart(2, '0')}
              </span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mt-0.5">
                {t(tr.seconds, lang)}
              </span>
            </div>
          </div>

          <p className="text-[11px] font-bold text-red-500/80 mt-4 tracking-wide group-hover:text-red-500 transition-colors flex items-center gap-1">
            <span>🔒</span>
            <span>{lang === 'ru' ? 'Нажмите, чтобы открыть секрет' : 'Click to enter Secret Page'}</span>
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default React.memo(LoveTimerCard);
