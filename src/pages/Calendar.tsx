import React, { useState, useMemo } from 'react';
import PageContainer from '@/components/layout/PageContainer';
import { format, isAfter, startOfDay, addDays, subDays, isBefore, getDaysInMonth, getDay, isSameDay } from 'date-fns';
import { ru } from 'date-fns/locale';
import { Heart, Lock, Unlock, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { dailyMessages } from '@/content';
import { useLang } from '@/context/LanguageContext';
import PrivacyTextMask from '@/components/PrivacyTextMask';
import DailyMessageText from '@/components/DailyMessageText';
import { translations, t } from '@/content/translations';
import { cn } from '@/lib/utils';
import FeedbackModal from '@/components/FeedbackModal';
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { fetchAllFeedback, saveFeedback } from "@/utils/feedbackStorage";
import { sendTelegramNotification } from "@/utils/telegram";
import { showSuccess } from "@/utils/toast";

const FIRST_DATE = new Date(2026, 5, 1); // June 1 2026
const WEEK_DAYS_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WEEK_DAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const CalendarPage = () => {
  const today = startOfDay(new Date());
  const [selected, setSelected] = useState<Date>(today);
  const [viewMonth, setViewMonth] = useState<Date>(new Date(today.getFullYear(), today.getMonth(), 1));
  const { lang } = useLang();
  const tr = translations.calendar;
  const dateLocale = lang === 'ru' ? ru : undefined;

  const isLocked = isAfter(startOfDay(selected), today);
  const selectedDateString = format(selected, 'yyyy-MM-dd');

  // Feedback + Calendar states
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [loggedFeedback, setLoggedFeedback] = useState<Record<string, { mood: number | null; note: string | null }>>({});
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});

  const [isEditingNote, setIsEditingNote] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);

  const loadFeedback = async () => {
    const feedback = await fetchAllFeedback();
    setLoggedFeedback(feedback);
  };

  React.useEffect(() => {
    loadFeedback();
  }, []);

  React.useEffect(() => {
    setIsEditingNote(false);
  }, [selected]);

  const handleSaveNote = async () => {
    const dateStr = format(selected, 'yyyy-MM-dd');
    const trimmedNote = noteInput.trim();

    // 1. Optimistic Update: Render note text immediately
    setLoggedFeedback(prev => ({
      ...prev,
      [dateStr]: {
        mood: prev[dateStr]?.mood ?? null,
        note: trimmedNote || null
      }
    }));

    setIsSavingNote(true);
    try {
      await saveFeedback(dateStr, {
        note: trimmedNote || null
      });

      if (trimmedNote) {
        let tgMsg = `🦁 <b>New Calendar Note from Lioness!</b>\n\n`;
        tgMsg += `📅 <b>Date:</b> <code>${dateStr}</code>\n`;
        tgMsg += `📝 <b>Note:</b>\n<blockquote>${trimmedNote}</blockquote>`;

        await sendTelegramNotification(tgMsg);
      }

      setIsEditingNote(false);
      showSuccess(lang === 'ru' ? "Заметка сохранена! ❤️" : "Note saved! ❤️");
    } catch (err: any) {
      console.error(err);
      showError(
        lang === 'ru'
          ? `Не удалось сохранить заметку: ${err.message || err}`
          : `Failed to save note: ${err.message || err}`
      );
      // Rollback optimistic update on write failure
      await loadFeedback();
    } finally {
      setIsSavingNote(false);
    }
  };
  const dailyContent = dailyMessages.find(m => m.date === selectedDateString);

  // Build the grid for viewMonth
  const { days, monthLabel } = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const total = getDaysInMonth(viewMonth);
    // Monday-based: getDay returns 0=Sun..6=Sat, convert to Mon=0..Sun=6
    const firstWeekday = (getDay(new Date(year, month, 1)) + 6) % 7;
    const label = format(viewMonth, lang === 'ru' ? 'LLLL yyyy' : 'MMMM yyyy', { locale: dateLocale });
    const cells: (Date | null)[] = [
      ...Array(firstWeekday).fill(null),
      ...Array.from({ length: total }, (_, i) => new Date(year, month, i + 1)),
    ];
    // Pad to full rows
    while (cells.length % 7 !== 0) cells.push(null);
    return { days: cells, monthLabel: label };
  }, [viewMonth, lang, dateLocale]);

  const canGoPrev = !isBefore(
    new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1),
    new Date(FIRST_DATE.getFullYear(), FIRST_DATE.getMonth(), 1)
  );

  const prevMonth = () => {
    if (!canGoPrev) return;
    setViewMonth(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  };
  const nextMonth = () => setViewMonth(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  const handleDayClick = (day: Date | null) => {
    if (!day) return;
    if (isBefore(startOfDay(day), FIRST_DATE)) return;
    setSelected(day);
  };

  const goToPrev = () => {
    setSelected(prev => {
      const candidate = subDays(prev, 1);
      if (isBefore(candidate, FIRST_DATE)) return prev;
      // Also update viewMonth if we cross a month boundary
      if (candidate.getMonth() !== prev.getMonth()) {
        setViewMonth(new Date(candidate.getFullYear(), candidate.getMonth(), 1));
      }
      return candidate;
    });
  };

  const goToNext = () => {
    setSelected(prev => {
      const next = addDays(prev, 1);
      if (next.getMonth() !== prev.getMonth()) {
        setViewMonth(new Date(next.getFullYear(), next.getMonth(), 1));
      }
      return next;
    });
  };

  const weekDays = lang === 'ru' ? WEEK_DAYS_RU : WEEK_DAYS_EN;

  return (
    <PageContainer>
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-4xl font-black text-foreground tracking-tighter">
          {t(tr.title, lang)}
        </h1>
        <p className="text-sm text-primary mt-1 font-medium">
          {t(tr.subtitle, lang)}
        </p>
      </div>

      <div className="space-y-4">
        {/* ── Calendar Card ── */}
        <div className="rounded-3xl border-[3px] border-border bg-card overflow-hidden shadow-sm">
          {/* Month navigation */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <button
              onClick={prevMonth}
              disabled={!canGoPrev}
              className="w-9 h-9 rounded-2xl border-[3px] border-border bg-background/40 flex items-center justify-center transition-all duration-200 hover:bg-primary/20 active:scale-95 disabled:opacity-25 disabled:pointer-events-none"
            >
              <ChevronLeft size={16} className="text-primary" />
            </button>
            <span className="font-black text-sm uppercase tracking-[0.15em] text-primary">
              {monthLabel}
            </span>
            <button
              onClick={nextMonth}
              className="w-9 h-9 rounded-2xl border-[3px] border-border bg-background/40 flex items-center justify-center transition-all duration-200 hover:bg-primary/20 active:scale-95"
            >
              <ChevronRight size={16} className="text-primary" />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 px-3 pb-1">
            {weekDays.map(d => (
              <div key={d} className="text-center text-[11px] font-black uppercase tracking-wider text-primary/60 py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-y-1 px-3 pb-5">
            {days.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="h-11" />;
              }

              const dayStart = startOfDay(day);
              const isBeforeFirst = isBefore(dayStart, FIRST_DATE);
              const isToday = isSameDay(day, today);
              const isSelected = isSameDay(day, selected);
              const isFuture = isAfter(dayStart, today);

              return (
                <button
                  key={day.toISOString()}
                  onClick={() => handleDayClick(day)}
                  disabled={isBeforeFirst}
                  className={cn(
                    'relative h-11 w-full flex flex-col items-center justify-center rounded-xl text-sm font-bold transition-all duration-200',
                    // Base state
                    !isBeforeFirst && 'cursor-pointer',
                    isBeforeFirst && 'opacity-20 pointer-events-none',
                    // Not selected hover
                    !isSelected && !isBeforeFirst && 'hover:bg-primary/20 hover:scale-105 active:scale-95',
                    // Today indicator (not selected)
                    isToday && !isSelected && 'ring-2 ring-primary/60 ring-inset text-primary',
                    // Future (locked) days
                    isFuture && !isSelected && 'text-primary/50',
                    // Past/today (unlocked)
                    !isFuture && !isSelected && !isToday && 'text-primary',
                    // Selected
                    isSelected && 'bg-primary text-primary-foreground scale-105 shadow-lg ring-2 ring-primary/40 ring-offset-1 ring-offset-card',
                  )}
                >
                  <span>{day.getDate()}</span>
                  {/* Indicators bottom line */}
                  <div className="absolute bottom-0.5 flex items-center justify-center gap-1 pointer-events-none select-none">
                    {/* Dot for days that have a message */}
                    {!isFuture && dailyMessages.some(m => m.date === format(day, 'yyyy-MM-dd')) && (
                      <span className={cn(
                        'w-1.5 h-1.5 rounded-full',
                        isSelected ? 'bg-primary-foreground/80' : 'bg-primary/70'
                      )} />
                    )}
                    {/* Tiny mood emoji indicator */}
                    {!isFuture && loggedFeedback[format(day, 'yyyy-MM-dd')]?.mood && (
                      <span className="text-[10px] leading-none">
                        {{
                          1: '🤒',
                          2: '😕',
                          3: '🦁',
                          4: '✨',
                          5: '👑',
                        }[loggedFeedback[format(day, 'yyyy-MM-dd')]?.mood as number]}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Status / Message Card ── */}
        {isLocked ? (
          <div key={selectedDateString} className="rounded-3xl border-[3px] border-border bg-secondary/60 overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* Decorative blobs */}
            <div className="absolute inset-0 pointer-events-none select-none overflow-hidden rounded-3xl">
              {[...Array(5)].map((_, i) => (
                <Lock
                  key={i}
                  size={24}
                  className="absolute text-border/20"
                  style={{ top: `${[12, 40, 60, 25, 70][i]}%`, left: `${[8, 70, 20, 85, 55][i]}%` }}
                />
              ))}
            </div>

            <div className="p-6 relative z-10">
              {/* Nav row */}
              <div className="flex items-center gap-3 mb-5">
                <button onClick={goToPrev} className="w-10 h-10 rounded-2xl border-[3px] border-border bg-card/50 flex items-center justify-center hover:bg-card transition-all duration-200 hover:scale-105 active:scale-95">
                  <ChevronLeft size={18} className="text-muted-foreground" />
                </button>
                <div className="flex-1 text-center">
                  <p className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                    {format(selected, 'EEEE', { locale: dateLocale })}
                  </p>
                  <p className="text-xl font-black text-muted-foreground/80 tracking-tight">
                    {format(selected, lang === 'ru' ? 'd MMMM yyyy' : 'MMMM d, yyyy', { locale: dateLocale })}
                  </p>
                </div>
                <button onClick={goToNext} className="w-10 h-10 rounded-2xl border-[3px] border-border bg-card/50 flex items-center justify-center hover:bg-card transition-all duration-200 hover:scale-105 active:scale-95">
                  <ChevronRight size={18} className="text-muted-foreground" />
                </button>
              </div>

              {/* Lock badge */}
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-border/30 border-[3px] border-border flex items-center justify-center shadow-inner">
                  <Lock size={26} className="text-muted-foreground" strokeWidth={2.5} />
                </div>
                <div className="flex items-center gap-2 bg-border/20 border-[2px] border-border rounded-full px-4 py-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-pulse" />
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                    {t(tr.locked, lang)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground/70 italic text-center leading-relaxed pt-1">
                  &ldquo;{t(tr.lockedQuote, lang)}&rdquo;
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div key={selectedDateString} className="rounded-3xl border-[3px] border-border bg-card overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="p-6">
              {/* Nav row */}
              <div className="flex items-center gap-3 mb-5">
                <button onClick={goToPrev} className="w-10 h-10 rounded-2xl border-[3px] border-border bg-background/40 flex items-center justify-center hover:bg-primary/20 transition-all duration-200 hover:scale-105 active:scale-95">
                  <ChevronLeft size={18} className="text-primary" />
                </button>
                <div className="flex-1 text-center">
                  <p className="text-[11px] font-black uppercase tracking-[0.2em] text-primary">
                    {format(selected, 'EEEE', { locale: dateLocale })}
                  </p>
                  <p className="text-xl font-black text-foreground tracking-tight">
                    {format(selected, lang === 'ru' ? 'd MMMM yyyy' : 'MMMM d, yyyy', { locale: dateLocale })}
                  </p>
                </div>
                <button onClick={goToNext} className="w-10 h-10 rounded-2xl border-[3px] border-border bg-background/40 flex items-center justify-center hover:bg-primary/20 transition-all duration-200 hover:scale-105 active:scale-95">
                  <ChevronRight size={18} className="text-primary" />
                </button>
              </div>

              {/* Unlock badge */}
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-primary/20 border-[3px] border-border flex items-center justify-center shadow-sm">
                  <Unlock size={26} className="text-primary" strokeWidth={2.5} />
                </div>
                <div className="flex items-center gap-2 bg-primary/20 border-[2px] border-primary/40 rounded-full px-4 py-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-primary">
                    {t(tr.unlocked, lang)}
                  </span>
                </div>

                {/* Message */}
                {dailyContent ? (
                  <div className="w-full mt-1 space-y-2">
                    <div className="flex items-center justify-center gap-1.5">
                      <Sparkles size={13} className="text-primary" />
                      <span className="font-black text-base text-primary">
                        <PrivacyTextMask textLength={dailyContent.title.length}>{dailyContent.title}</PrivacyTextMask>
                      </span>
                      <Sparkles size={13} className="text-primary" />
                    </div>
                    <div className="bg-primary/10 border-[3px] border-border rounded-2xl p-4">
                      <p className="text-sm text-foreground font-medium leading-relaxed text-center whitespace-pre-line">
                        <DailyMessageText
                          message={dailyContent.message}
                          hideSecondLine={dailyContent.hideSecondLine}
                          resetKey={selectedDateString}
                          hintAlign="center"
                        />
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="w-full mt-1">
                    <div className="bg-primary/10 border-[3px] border-border rounded-2xl p-4 flex items-center justify-center gap-2">
                      <Heart size={14} className="text-primary" fill="currentColor" />
                      <p className="text-sm text-foreground/80 italic">
                        {t(tr.freeDay, lang)}
                      </p>
                      <Heart size={14} className="text-primary" fill="currentColor" />
                    </div>
                  </div>
                )}

                {/* Daily Mood section */}
                {(() => {
                  const dayStr = format(selected, 'yyyy-MM-dd');
                  const dayMood = loggedFeedback[dayStr]?.mood;
                  const moodTr = translations.home.feedback;

                  return dayMood ? (
                    <div className="w-full mt-3 bg-primary/5 border-[3px] border-border border-dashed rounded-2xl p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-card border-[3px] border-border flex items-center justify-center text-xl shadow-sm overflow-hidden flex-shrink-0">
                          {imgErrors[dayMood] ? (
                            <span className="text-xl select-none">🦁</span>
                          ) : (
                            <img
                              src={`/moods/mood${dayMood}.svg`}
                              alt={`Mood ${dayMood}`}
                              className="w-8 h-8 object-contain"
                              loading="lazy"
                              decoding="async"
                              onError={() => setImgErrors(prev => ({ ...prev, [dayMood]: true }))}
                            />
                          )}
                        </div>
                        <div className="text-left">
                          <p className="text-[10px] font-black uppercase tracking-wider text-primary">
                            {lang === 'ru' ? 'Настроение дня' : 'Daily Mood'}
                          </p>
                          <p className="text-sm font-black text-foreground leading-snug">
                            {t(moodTr[`level${dayMood}` as keyof typeof moodTr], lang)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs font-black text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
                          {dayMood}/5
                        </span>
                        <button
                          onClick={() => setIsFeedbackOpen(true)}
                          className="text-[10px] font-black uppercase tracking-wider text-primary bg-primary/20 px-2.5 py-1.5 rounded-xl border border-primary/30 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          {lang === 'ru' ? 'Изменить' : 'Edit'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full mt-3 bg-primary/5 border-[3px] border-border border-dashed rounded-2xl p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2.5 flex-1">
                        <span className="text-xl select-none">🤔</span>
                        <p className="text-xs text-muted-foreground font-bold text-left">
                          {lang === 'ru' ? 'Настроение на этот день не записано.' : 'No mood logged for this day.'}
                        </p>
                      </div>
                      <button
                        onClick={() => setIsFeedbackOpen(true)}
                        className="text-xs font-black uppercase tracking-wider bg-primary border-[3px] border-border text-primary-foreground px-4 py-2 rounded-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer flex-shrink-0"
                      >
                        {lang === 'ru' ? 'Записать' : 'Log Mood'}
                      </button>
                    </div>
                  );
                })()}

                {/* Her calendar notes section */}
                {(() => {
                  const dayStr = format(selected, 'yyyy-MM-dd');
                  const dayNote = loggedFeedback[dayStr]?.note || "";

                  return (
                    <div className="w-full mt-3 space-y-2">
                      <div className="flex items-center justify-between pl-1">
                        <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                          {t(translations.calendar.notesTitle, lang)}
                        </span>
                        {!isEditingNote && dayNote && (
                          <button
                            onClick={() => {
                              setNoteInput(dayNote);
                              setIsEditingNote(true);
                            }}
                            className="text-[10px] font-black uppercase tracking-wider text-primary bg-primary/10 px-2 py-1 rounded-lg border border-primary/20 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                          >
                            {t(translations.calendar.editNoteBtn, lang)}
                          </button>
                        )}
                      </div>

                      {isEditingNote ? (
                        <div className="space-y-2">
                          <Textarea
                            value={noteInput}
                            onChange={(e) => setNoteInput(e.target.value)}
                            placeholder={t(translations.calendar.notePlaceholder, lang)}
                            className="min-h-[85px] rounded-2xl border-[3px] border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:ring-primary focus-visible:ring-offset-0 focus-visible:border-primary resize-none text-sm font-medium transition-all"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setIsEditingNote(false)}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold border-2 border-border text-foreground bg-card hover:bg-muted/10 transition-all active:scale-[0.98]"
                            >
                              {t(translations.calendar.cancelBtn, lang)}
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveNote}
                              disabled={isSavingNote}
                              className="px-4 py-1.5 rounded-xl text-xs font-bold bg-primary border-2 border-border text-primary-foreground hover:opacity-90 transition-all active:scale-[0.98] flex items-center gap-1.5"
                            >
                              {isSavingNote ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                t(translations.calendar.saveNoteBtn, lang)
                              )}
                            </button>
                          </div>
                        </div>
                      ) : dayNote ? (
                        <div className="bg-primary/5 border-[3px] border-border border-dashed rounded-2xl p-4">
                          <p className="text-sm text-foreground font-medium leading-relaxed italic text-center">
                            &ldquo;<PrivacyTextMask textLength={dayNote.length}>{dayNote}</PrivacyTextMask>&rdquo;
                          </p>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setNoteInput("");
                            setIsEditingNote(true);
                          }}
                          className="w-full py-3 rounded-2xl border-[3px] border-border border-dashed text-xs font-bold text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/5 transition-all flex items-center justify-center gap-1"
                        >
                          + {t(translations.calendar.addNoteBtn, lang)}
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
      </div>
      <FeedbackModal
        isOpen={isFeedbackOpen}
        selectedDate={selected}
        showCommentInput={false}
        onClose={(updatedMood) => {
          setIsFeedbackOpen(false);
          if (updatedMood !== undefined) {
            const dateStr = format(selected, 'yyyy-MM-dd');
            setLoggedFeedback(prev => ({
              ...prev,
              [dateStr]: {
                note: prev[dateStr]?.note ?? null,
                mood: updatedMood
              }
            }));
          } else {
            loadFeedback();
          }
        }}
      />
    </PageContainer>
  );
};

export default CalendarPage;
