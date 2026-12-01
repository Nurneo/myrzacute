import React, { useEffect, useState } from 'react';
import PrivacyTextMask from '@/components/PrivacyTextMask';
import SpoilerLine from '@/components/SpoilerLine';
import { useSafeMode } from '@/context/SafeModeContext';
import { useLang } from '@/context/LanguageContext';

interface DailyMessageTextProps {
  message: string;
  hideSecondLine?: boolean;
  resetKey?: string;
  hintAlign?: 'left' | 'center';
}

export const DailyMessageText: React.FC<DailyMessageTextProps> = ({
  message,
  hideSecondLine = false,
  resetKey,
  hintAlign = 'left',
}) => {
  const { isSafeMode } = useSafeMode();
  const { lang } = useLang();
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setRevealed(false);
  }, [resetKey, message]);

  if (isSafeMode) {
    return (
      <>
        &ldquo;<PrivacyTextMask textLength={message.length}>{message}</PrivacyTextMask>&rdquo;
      </>
    );
  }

  const newlineIdx = message.indexOf('\n');
  const hasTwoLines = hideSecondLine && newlineIdx !== -1;

  if (!hasTwoLines) {
    return <>&ldquo;{message}&rdquo;</>;
  }

  const firstLine = message.slice(0, newlineIdx);
  const secondLine = message.slice(newlineIdx + 1);

  return (
    <>
      <span>
        &ldquo;{firstLine}
        {'\n'}
        <SpoilerLine
          revealed={revealed}
          onReveal={() => setRevealed(true)}
          revealLabel={lang === 'ru' ? 'Нажми, чтобы открыть вторую строку' : 'Tap to reveal the second line'}
        >
          {secondLine}&rdquo;
        </SpoilerLine>
      </span>
      {!revealed && (
        <span
          className={`block text-[11px] font-bold not-italic tracking-wide text-primary/65 mt-2 animate-pulse select-none ${
            hintAlign === 'center' ? 'text-center' : 'text-left'
          }`}
        >
          {lang === 'ru' ? '❄️ Нажми на заснеженную строку, чтобы открыть' : '❄️ Tap the hidden line to reveal'}
        </span>
      )}
    </>
  );
};

export default DailyMessageText;
