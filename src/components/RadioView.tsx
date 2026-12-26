import { useMemo, useState } from 'react';
import { Loader2, Pause, Play, Radio, Search, X } from 'lucide-react';
import { RADIO_STATIONS } from '../data/radios';
import { buildTrackForRadio } from '../data/entries';
import type { PlaybackTrack, RadioStation } from '../types/content';
import { IslamicRosette } from './IslamicOrnament';
import { stripTashkeel, toArabicDigits } from '../utils/arabic';

interface RadioViewProps {
  activeTrack: PlaybackTrack | null;
  isPlaying: boolean;
  isLoading: boolean;
  onPlayRadioQueue: (queue: PlaybackTrack[], startIndex: number) => void;
  onTogglePlay: () => void;
}

type RadioCategoryFilter = 'all' | 'sudan' | 'general' | 'reciters';

export function RadioView({
  activeTrack,
  isPlaying,
  isLoading,
  onPlayRadioQueue,
  onTogglePlay,
}: RadioViewProps) {
  const [category, setCategory] = useState<RadioCategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(
    () => ({
      all: RADIO_STATIONS.length,
      sudan: RADIO_STATIONS.filter((r) => r.category === 'sudan').length,
      general: RADIO_STATIONS.filter((r) => r.category === 'general').length,
      reciters: RADIO_STATIONS.filter((r) => r.category === 'reciters').length,
    }),
    [],
  );

  const filteredStations = useMemo(() => {
    const q = stripTashkeel(searchQuery);
    return RADIO_STATIONS.filter((station) => {
      if (category !== 'all' && station.category !== category) {
        return false;
      }
      if (!q) {
        return true;
      }
      return stripTashkeel(station.name).includes(q);
    });
  }, [category, searchQuery]);

  const handlePlayStation = (station: RadioStation, indexInFiltered: number) => {
    const isSame = activeTrack?.kind === 'radio' && activeTrack.id === `radio-${station.id}`;
    if (isSame) {
      onTogglePlay();
      return;
    }
    const queue = filteredStations.map((s) => buildTrackForRadio(s));
    onPlayRadioQueue(queue, indexInFiltered);
  };

  const tabs: Array<{ id: RadioCategoryFilter; label: string; count: number }> = [
    { id: 'all', label: 'الكل', count: counts.all },
    { id: 'sudan', label: 'إذاعات السودان', count: counts.sudan },
    { id: 'general', label: 'الرقية والتفسير والعامة', count: counts.general },
    { id: 'reciters', label: 'إذاعات القراء', count: counts.reciters },
  ];

  return (
    <section className="max-w-5xl mx-auto py-8 sm:py-10 space-y-8">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium text-[var(--accent)] tabular-nums">
            بث مباشر ٢٤ ساعة · {toArabicDigits(counts.all)} قناة إذاعية عبر الإنترنت
          </p>
          <IslamicRosette className="w-7 h-7 text-[var(--accent)] opacity-80 shrink-0" />
        </div>
        <h1 className="font-quran text-3xl sm:text-4xl lg:text-[2.7rem] font-bold text-[var(--ink)] leading-[1.3]">
          إذاعات القرآن الكريم ٢٤ ساعة
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-2xl leading-relaxed">
          استمع مباشرةً على مدار الساعة إلى إذاعات قرّاء جمهورية السودان، وإذاعة الرقية الشرعية، والتفسير، وجميع إذاعات القرآن الكريم عبر الإنترنت.
        </p>
      </div>

      {/* Category Filter + Search */}
      <div className="space-y-4 border-y border-[var(--border)] py-4">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white dark:text-[#08150e]'
                    : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.label} ({toArabicDigits(tab.count)})
              </button>
            );
          })}
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[var(--accent)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم الإذاعة أو القارئ (مثال: نورين، الزين، الرقية)..."
            className="w-full h-10 pr-9 pl-9 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
              aria-label="مسح البحث"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Stations Directory */}
      {filteredStations.length === 0 ? (
        <div className="py-16 text-center text-sm text-[var(--ink-muted)]">
          لا توجد قناة مطابقة للبحث.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 border-t border-[var(--border)]">
          {filteredStations.map((station, idx) => {
            const isThisActive =
              activeTrack?.kind === 'radio' && activeTrack.id === `radio-${station.id}`;
            const metaText =
              station.category === 'sudan'
                ? 'إذاعة من جمهورية السودان · ٢٤ ساعة'
                : station.category === 'general'
                  ? 'قناة عامة · ٢٤ ساعة'
                  : 'إذاعة قارئ · ٢٤ ساعة';

            return (
              <div
                key={station.id}
                className={`flex items-center justify-between gap-3 py-4 border-b border-[var(--border-subtle)] transition-colors ${
                  isThisActive ? 'bg-[var(--accent-soft)]/70 -mx-2 px-2 rounded-lg' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => handlePlayStation(station, idx)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-right cursor-pointer group"
                >
                  <span
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      isThisActive
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white dark:text-[#08150e]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--accent)] group-hover:border-[var(--accent)]'
                    }`}
                  >
                    <Radio className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="text-sm sm:text-base font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors block truncate">
                      إذاعة {station.name}
                    </span>
                    <span className="text-xs text-[var(--ink-muted)] block truncate">
                      {isThisActive && isPlaying ? 'قيد البث الآن · مباشر' : metaText}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePlayStation(station, idx)}
                  className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                    isThisActive
                      ? 'bg-[var(--accent)] text-white dark:text-[#08150e]'
                      : 'border border-[var(--border)] bg-[var(--canvas)] text-[var(--accent)] hover:bg-[var(--accent-soft)]'
                  }`}
                  aria-label={
                    isThisActive && isPlaying
                      ? `إيقاف إذاعة ${station.name}`
                      : `تشغيل إذاعة ${station.name}`
                  }
                >
                  {isThisActive && isLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isThisActive && isPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  <span>{isThisActive && isPlaying ? 'إيقاف' : 'تشغيل'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
