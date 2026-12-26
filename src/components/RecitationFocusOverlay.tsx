import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Moon,
  Pause,
  Play,
  Repeat,
  Sun,
  X,
} from 'lucide-react';
import type {
  PlaybackTrack,
  Reciter,
  RepeatMode,
  ThemeMode,
  TtsVoice,
} from '../types/content';
import { IslamicRosette, ManuscriptDivider } from './IslamicOrnament';
import { formatTime, toArabicDigits } from '../utils/arabic';
import { fetchSurahTafsir, getCachedSurahTafsir } from '../utils/tafsir';

interface RecitationFocusOverlayProps {
  open: boolean;
  onClose: () => void;
  currentTrack: PlaybackTrack | null;
  currentIndex: number;
  queueLength: number;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  repeatMode: RepeatMode;
  repeatRemaining: number | null;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  reciters: Reciter[];
  selectedReciterId: string;
  onSelectReciter: (id: string) => void;
  ttsVoices: TtsVoice[];
  selectedTtsVoice: TtsVoice['id'];
  onSelectTtsVoice: (id: TtsVoice['id']) => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (time: number) => void;
  onCycleRepeat: () => void;
  onCycleRate: () => void;
}

export function RecitationFocusOverlay({
  open,
  onClose,
  currentTrack,
  currentIndex,
  queueLength,
  isPlaying,
  isLoading,
  currentTime,
  duration,
  playbackRate,
  repeatMode,
  repeatRemaining,
  theme,
  onChangeTheme,
  reciters,
  selectedReciterId,
  onSelectReciter,
  ttsVoices,
  selectedTtsVoice,
  onSelectTtsVoice,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onCycleRepeat,
  onCycleRate,
}: RecitationFocusOverlayProps) {
  const [showTafsir, setShowTafsir] = useState(false);
  const [tafsirMap, setTafsirMap] = useState<Record<number, string> | null>(null);
  const [loadingTafsir, setLoadingTafsir] = useState(false);

  const surahNum = currentTrack?.kind === 'ayah' ? currentTrack.surah : undefined;

  useEffect(() => {
    if (!open || !showTafsir || !surahNum) {
      return;
    }
    const cached = getCachedSurahTafsir(surahNum);
    if (cached) {
      setTafsirMap(cached);
      setLoadingTafsir(false);
      return;
    }
    let cancelled = false;
    setLoadingTafsir(true);
    fetchSurahTafsir(surahNum)
      .then((map) => {
        if (!cancelled) {
          setTafsirMap(map);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTafsirMap(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingTafsir(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, showTafsir, surahNum]);

  useEffect(() => {
    if (!open) {
      setShowTafsir(false);
    }
  }, [open]);

  if (!open || !currentTrack) {
    return null;
  }

  const isRadio = currentTrack.kind === 'radio' || Boolean(currentTrack.isLive);
  const progress = !isRadio && duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const repeatLabel =
    repeatMode === 'off'
      ? 'تكرار'
      : repeatMode === 'infinite'
        ? '∞'
        : `${toArabicDigits(repeatRemaining ?? Number(repeatMode))}×`;

  const isDark = theme === 'dark';

  const fromAyah = currentTrack.fromAyah ?? 1;
  const toAyah = Math.min(currentTrack.toAyah ?? fromAyah, fromAyah + 14);
  const tafsirNumbers: number[] = [];
  if (surahNum) {
    for (let i = fromAyah; i <= toAyah; i += 1) {
      tafsirNumbers.push(i);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--canvas)] text-[var(--ink)] flex flex-col transition-colors duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="وضع التلاوة"
    >
      {/* Top Bar: Tafsir + Day/Night toggle + Close */}
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 min-w-0">
          <IslamicRosette className="w-6 h-6 text-[var(--accent)] shrink-0" />
          <span className="text-sm font-semibold truncate">{currentTrack.title}</span>
          {queueLength > 1 && (
            <span className="text-xs text-[var(--ink-muted)] tabular-nums whitespace-nowrap shrink-0">
              {toArabicDigits(currentIndex + 1)} / {toArabicDigits(queueLength)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {surahNum && (
            <button
              type="button"
              onClick={() => setShowTafsir((v) => !v)}
              className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showTafsir
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--accent-soft)]'
              }`}
              title="عرض التفسير الميسر"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span className="hidden sm:inline">التفسير</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onChangeTheme(isDark ? 'light' : 'dark')}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--accent-soft)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>النهاري</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>الليلي</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            aria-label="إغلاق وضع التلاوة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Centered Recitation Text + Optional Tafsir Panel */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-10 flex flex-col items-center">
        <div className="max-w-3xl w-full text-center space-y-6 my-auto">
          <p className="text-xs sm:text-sm text-[var(--ink-muted)]">
            {currentTrack.subtitle}
          </p>

          <ManuscriptDivider className="max-w-xs mx-auto" />

          <p className="font-quran text-2xl sm:text-4xl leading-[2.25] text-[var(--ink)] px-2">
            {currentTrack.displayText || currentTrack.text || ''}
          </p>

          {showTafsir && surahNum && (
            <div className="text-right rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                <BookOpen className="w-4 h-4" />
                <span>التفسير الميسر · {currentTrack.title}</span>
              </div>
              {loadingTafsir ? (
                <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                  <span>جارٍ تحميل التفسير الميسر...</span>
                </div>
              ) : tafsirMap ? (
                <div className="space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {tafsirNumbers.map((num) => {
                    const txt = tafsirMap[num];
                    if (!txt) {
                      return null;
                    }
                    return (
                      <p key={num}>
                        <span className="font-semibold text-[var(--accent)] ml-1.5 tabular-nums">
                          ﴿{toArabicDigits(num)}﴾
                        </span>
                        {txt}
                      </p>
                    );
                  })}
                  {(currentTrack.toAyah ?? fromAyah) > toAyah && (
                    <p className="text-xs text-[var(--ink-muted)] pt-1">
                      افتح السورة من قسم القرآن للاطلاع على تفسير كامل آياتها.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[var(--ink-muted)]">
                  تعذر تحميل التفسير حالياً.
                </p>
              )}
            </div>
          )}

          <ManuscriptDivider className="max-w-xs mx-auto" />
        </div>
      </div>

      {/* Bottom Controls inside Focus Mode */}
      <div className="w-full border-t border-[var(--border)] bg-[var(--surface)]/70">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 space-y-4">
          {/* Seek Bar or Live Label */}
          {isRadio ? (
            <p className="text-center text-xs font-medium text-[var(--bronze)]">
              بث مباشر على مدار ٢٤ ساعة
            </p>
          ) : (
            <div className="space-y-1.5">
              <div
                className="w-full h-1.5 rounded-full bg-[var(--border)] cursor-pointer overflow-hidden"
                onClick={(e) => {
                  if (duration <= 0) {
                    return;
                  }
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (rect.right - e.clientX) / rect.width));
                  onSeek(ratio * duration);
                }}
                aria-hidden="true"
              >
                <div
                  className="h-full bg-[var(--accent)] transition-[width] duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] tabular-nums">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          )}

          {/* Playback Row */}
          <div className={`flex flex-wrap items-center gap-4 ${isRadio ? 'justify-center' : 'justify-between'}`}>
            {/* Reciter / Voice Selector */}
            {!isRadio && (
              <div className="min-w-0">
                {currentTrack.kind === 'ayah' ? (
                  <select
                    aria-label="اختر قارئاً من جمهورية السودان"
                    value={selectedReciterId}
                    onChange={(e) => onSelectReciter(e.target.value)}
                    className="h-9 px-2.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                  >
                    {reciters.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    aria-label="اختر الصوت"
                    value={selectedTtsVoice}
                    onChange={(e) => onSelectTtsVoice(e.target.value as TtsVoice['id'])}
                    className="h-9 px-2.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                  >
                    {ttsVoices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Center Prev / Play / Next */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onPrev}
                disabled={currentIndex <= 0 && (isRadio || currentTime <= 3)}
                className="w-10 h-10 inline-flex items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface-elevated)] disabled:opacity-35 transition-colors cursor-pointer"
                aria-label="السابق"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                disabled={isLoading}
                className="w-14 h-14 inline-flex items-center justify-center rounded-full bg-[var(--accent)] text-white dark:text-[#08150e] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer disabled:opacity-70"
                aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              >
                {isLoading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-6 h-6 fill-current" />
                ) : (
                  <Play className="w-6 h-6 fill-current mr-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                disabled={currentIndex >= queueLength - 1 && (isRadio || repeatMode !== 'infinite')}
                className="w-10 h-10 inline-flex items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface-elevated)] disabled:opacity-35 transition-colors cursor-pointer"
                aria-label="التالي"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>

            {/* Repeat & Speed */}
            {!isRadio && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onCycleRepeat}
                  className={`h-9 px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    repeatMode !== 'off'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-secondary)]'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span className="tabular-nums">{repeatLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={onCycleRate}
                  className="h-9 px-2.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-secondary)] tabular-nums cursor-pointer"
                >
                  {playbackRate}×
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
