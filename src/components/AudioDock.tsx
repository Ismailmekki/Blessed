import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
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
import { formatTime, toArabicDigits } from '../utils/arabic';

interface AudioDockProps {
  currentTrack: PlaybackTrack | null;
  currentIndex: number;
  queueLength: number;
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  currentTime: number;
  duration: number;
  playbackRate: number;
  repeatMode: RepeatMode;
  repeatRemaining: number | null;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onOpenFocus: () => void;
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
  onClose: () => void;
  onClearError: () => void;
}

export function AudioDock({
  currentTrack,
  currentIndex,
  queueLength,
  isPlaying,
  isLoading,
  error,
  currentTime,
  duration,
  playbackRate,
  repeatMode,
  repeatRemaining,
  theme,
  onChangeTheme,
  onOpenFocus,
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
  onClose,
  onClearError,
}: AudioDockProps) {
  if (!currentTrack && !error) {
    return null;
  }

  const isRadio = currentTrack?.kind === 'radio' || Boolean(currentTrack?.isLive);
  const progress = !isRadio && duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const isDark = theme === 'dark';

  const repeatLabel =
    repeatMode === 'off'
      ? 'تكرار'
      : repeatMode === 'infinite'
        ? '∞'
        : `${toArabicDigits(repeatRemaining ?? Number(repeatMode))}×`;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-40 pb-[env(safe-area-inset-bottom)] bg-[var(--surface-elevated)]/95 backdrop-blur-md border-t border-[var(--border)] shadow-[0_-4px_24px_rgba(28,25,23,0.06)]"
      role="region"
      aria-label="مشغل الصوت"
    >
      {error && (
        <div className="bg-red-950/90 text-red-50 px-4 py-2 text-xs flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-red-200 hover:text-white underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            إخفاء
          </button>
        </div>
      )}

      {/* Slim interactive progress rail (disabled for live radio) */}
      {isRadio ? (
        <div className="w-full h-1 bg-[var(--border-subtle)]" aria-hidden="true">
          <div className="h-full w-full bg-[var(--accent)]/60" />
        </div>
      ) : (
        <div
          className="w-full h-1 bg-[var(--border-subtle)] cursor-pointer relative group"
          onClick={(e) => {
            if (duration <= 0) {
              return;
            }
            const rect = e.currentTarget.getBoundingClientRect();
            const clickRatio = Math.max(0, Math.min(1, (rect.right - e.clientX) / rect.width));
            onSeek(clickRatio * duration);
          }}
          aria-hidden="true"
        >
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
        {/* Track Info */}
        <button
          type="button"
          onClick={onOpenFocus}
          className="min-w-0 flex-1 text-right cursor-pointer group"
          title="فتح شاشة التلاوة"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors truncate">
              {currentTrack?.title}
            </span>
            {queueLength > 1 && (
              <span className="hidden sm:inline text-xs text-[var(--ink-muted)] tabular-nums whitespace-nowrap shrink-0">
                {toArabicDigits(currentIndex + 1)} / {toArabicDigits(queueLength)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] truncate">
            <span className="truncate">
              {isLoading
                ? currentTrack?.kind === 'dua'
                  ? 'جارٍ تجهيز القراءة الصوتية للدعاء...'
                  : isRadio
                    ? 'جارٍ الاتصال بالبث المباشر...'
                    : 'جارٍ تحميل التلاوة...'
                : currentTrack?.subtitle}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline tabular-nums whitespace-nowrap shrink-0">
              {isRadio ? 'بث مباشر ٢٤ ساعة' : `${formatTime(currentTime)} / ${formatTime(duration)}`}
            </span>
          </div>
        </button>

        {/* Center Playback Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            disabled={currentIndex <= 0 && (isRadio || currentTime <= 3)}
            className="w-8 h-8 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--surface)] disabled:opacity-35 transition-colors cursor-pointer"
            aria-label="السابق"
            title="السابق"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={isLoading}
            className="w-10 h-10 sm:w-11 sm:h-11 inline-flex items-center justify-center rounded-full bg-[var(--accent)] text-white dark:text-[#08150e] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer disabled:opacity-70"
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current mr-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={currentIndex >= queueLength - 1 && (isRadio || repeatMode !== 'infinite')}
            className="w-8 h-8 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--surface)] disabled:opacity-35 transition-colors cursor-pointer"
            aria-label="التالي"
            title="التالي"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        {/* Utility Controls: Day/Night + Focus View + Sudanese Reciter + Repeat + Speed */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onChangeTheme(isDark ? 'light' : 'dark')}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            aria-label={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            title={isDark ? 'الوضع النهاري عند التلاوة' : 'الوضع الليلي عند التلاوة'}
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-[var(--bronze)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--accent)]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenFocus}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            aria-label="فتح وضع التلاوة"
            title="شاشة التلاوة المركّزة"
          >
            <Maximize2 className="w-4 h-4" />
          </button>

          {!isRadio && (
            currentTrack?.kind === 'ayah' ? (
              <select
                id="dock-reciter"
                aria-label="اختر قارئاً من جمهورية السودان"
                value={selectedReciterId}
                onChange={(e) => onSelectReciter(e.target.value)}
                className="h-9 px-2.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer max-w-[205px]"
              >
                {reciters.map((reciter) => (
                  <option key={reciter.id} value={reciter.id}>
                    {reciter.name}
                  </option>
                ))}
              </select>
            ) : (
              <select
                id="dock-voice"
                aria-label="اختر الصوت"
                value={selectedTtsVoice}
                onChange={(e) => onSelectTtsVoice(e.target.value as TtsVoice['id'])}
                className="h-9 px-2.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
              >
                {ttsVoices.map((voice) => (
                  <option key={voice.id} value={voice.id}>
                    {voice.name}
                  </option>
                ))}
              </select>
            )
          )}

          {!isRadio && (
            <>
              <button
                type="button"
                onClick={onCycleRepeat}
                className={`h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  repeatMode !== 'off'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--surface)]'
                }`}
                title="تكرار المقطع"
              >
                <Repeat className="w-3.5 h-3.5" />
                <span className="tabular-nums">{repeatLabel}</span>
              </button>

              <button
                type="button"
                onClick={onCycleRate}
                className="h-9 px-2.5 rounded-lg text-xs font-medium border border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--surface)] transition-colors tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
                title="سرعة التلاوة"
              >
                {playbackRate}×
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            aria-label="إغلاق المشغل"
            title="إغلاق المشغل"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Quick Controls: Day/Night + Close */}
        <div className="flex md:hidden items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onChangeTheme(isDark ? 'light' : 'dark')}
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            aria-label={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-[var(--bronze)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--accent)]" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            aria-label="إغلاق المشغل"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
