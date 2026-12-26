import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  Copy,
  Loader2,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import type { EntryItem, PlaybackTrack } from '../types/content';
import { buildTracksForEntry } from '../data/entries';
import { toArabicDigits } from '../utils/arabic';
import { fetchSurahTafsir, getCachedSurahTafsir } from '../utils/tafsir';

interface EntryCardProps {
  entry: EntryItem;
  indexInView: number;
  folderName?: string;
  showFolderName?: boolean;
  fontSize: number;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  activeTrack: PlaybackTrack | null;
  isPlaying: boolean;
  isLoading: boolean;
  onPlayEntryFrom: (tracks: PlaybackTrack[], startIndex: number) => void;
  onTogglePlay: () => void;
}

export function EntryCard({
  entry,
  indexInView,
  folderName,
  showFolderName = false,
  fontSize,
  isBookmarked,
  onToggleBookmark,
  activeTrack,
  isPlaying,
  isLoading,
  onPlayEntryFrom,
  onTogglePlay,
}: EntryCardProps) {
  const [copied, setCopied] = useState(false);
  const [openTafsirSegs, setOpenTafsirSegs] = useState<Record<string, boolean>>({});
  const [tafsirBySurah, setTafsirBySurah] = useState<Record<number, Record<number, string>>>({});
  const [loadingTafsirSegs, setLoadingTafsirSegs] = useState<Record<string, boolean>>({});
  const [tafsirErrors, setTafsirErrors] = useState<Record<string, string>>({});
  const articleRef = useRef<HTMLElement | null>(null);

  const isThisEntryActive = activeTrack?.entryId === entry.id;
  const entryTracks = buildTracksForEntry(entry);

  useEffect(() => {
    if (isThisEntryActive && articleRef.current) {
      const rect = articleRef.current.getBoundingClientRect();
      const inView = rect.top >= 80 && rect.bottom <= window.innerHeight - 90;
      if (!inView) {
        articleRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [isThisEntryActive, activeTrack?.entryId]);

  const handleToggleTafsir = async (segmentId: string, surahNumber: number) => {
    const currentlyOpen = Boolean(openTafsirSegs[segmentId]);
    if (currentlyOpen) {
      setOpenTafsirSegs((prev) => ({ ...prev, [segmentId]: false }));
      return;
    }

    setOpenTafsirSegs((prev) => ({ ...prev, [segmentId]: true }));

    if (tafsirBySurah[surahNumber]) {
      return;
    }

    const cached = getCachedSurahTafsir(surahNumber);
    if (cached) {
      setTafsirBySurah((prev) => ({ ...prev, [surahNumber]: cached }));
      return;
    }

    setLoadingTafsirSegs((prev) => ({ ...prev, [segmentId]: true }));
    setTafsirErrors((prev) => {
      const copy = { ...prev };
      delete copy[segmentId];
      return copy;
    });

    try {
      const map = await fetchSurahTafsir(surahNumber);
      setTafsirBySurah((prev) => ({ ...prev, [surahNumber]: map }));
    } catch {
      setTafsirErrors((prev) => ({
        ...prev,
        [segmentId]: 'تعذر تحميل التفسير الميسر. تحقق من الاتصال ثم أعد المحاولة.',
      }));
    } finally {
      setLoadingTafsirSegs((prev) => ({ ...prev, [segmentId]: false }));
    }
  };

  const handleCopy = async () => {
    const parts: string[] = [entry.title];
    for (const seg of entry.segments) {
      if (seg.kind === 'dua') {
        parts.push(seg.text);
      } else {
        const ayahsText = seg.ayahs.map((a) => `${a.text} ﴿${toArabicDigits(a.ayah)}﴾`).join(' ');
        parts.push(`{ ${ayahsText} }`);
        if (seg.afterText) {
          parts.push(seg.afterText);
        }
      }
    }
    parts.push(`(${entry.sourceRef})`);
    try {
      await navigator.clipboard.writeText(parts.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handlePrimaryPlayClick = () => {
    if (isThisEntryActive) {
      onTogglePlay();
    } else {
      onPlayEntryFrom(entryTracks, 0);
    }
  };

  const typeLabel =
    entry.type === 'ayah' ? 'قرآن كريم' : entry.type === 'dua' ? 'دعاء' : 'دعاء وآيات';

  return (
    <article
      ref={articleRef}
      id={`entry-${entry.id}`}
      className={`py-8 sm:py-10 border-b border-[var(--border)] transition-colors duration-200 ${
        isThisEntryActive ? 'bg-[var(--accent-soft)]/55 -mx-4 px-4 sm:-mx-6 sm:px-6 rounded-xl' : ''
      }`}
    >
      <header className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-muted)]">
            <span className="tabular-nums font-semibold text-[var(--accent)]">
              {toArabicDigits(String(indexInView + 1).padStart(2, '0'))}
            </span>
            <span aria-hidden="true">·</span>
            <span>{typeLabel}</span>
            {showFolderName && folderName && (
              <>
                <span aria-hidden="true">·</span>
                <span>{folderName}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{entry.sourceRef}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{entry.pageLabel}</span>
          </div>

          <h3 className="text-xl sm:text-2xl font-semibold text-[var(--ink)] leading-snug">
            {entry.title}
          </h3>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryPlayClick}
            className={`h-9 px-3.5 inline-flex items-center gap-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isThisEntryActive
                ? 'bg-[var(--accent)] text-white dark:text-[#08150e]'
                : 'border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:border-[var(--accent)]/40'
            }`}
          >
            {isThisEntryActive && isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isThisEntryActive && isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>
              {isThisEntryActive && isLoading
                ? 'جارٍ التحميل'
                : isThisEntryActive && isPlaying
                  ? 'إيقاف مؤقت'
                  : 'استماع'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-transparent text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            aria-label="نسخ النص"
            title={copied ? 'تم النسخ' : 'نسخ النص'}
          >
            {copied ? (
              <Check className="w-4 h-4 text-[var(--accent)]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleBookmark(entry.id)}
            className={`w-9 h-9 inline-flex items-center justify-center rounded-lg border border-transparent transition-colors cursor-pointer ${
              isBookmarked
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface)]'
            }`}
            aria-label={isBookmarked ? 'إزالة من المحفوظات' : 'حفظ في المفضلة'}
            title={isBookmarked ? 'إزالة من المحفوظات' : 'حفظ في المفضلة'}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>
      </header>

      <div className="space-y-6">
        {entry.segments.map((segment) => {
          if (segment.kind === 'dua') {
            const isSegActive = isThisEntryActive && activeTrack?.segmentId === segment.id;
            const segTrackIndex = entryTracks.findIndex((t) => t.segmentId === segment.id);
            return (
              <div
                key={segment.id}
                className={`rounded-xl px-4 py-4 sm:px-6 sm:py-5 border transition-colors ${
                  isSegActive
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]/35'
                    : 'bg-[var(--surface)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="text-xs font-medium text-[var(--accent)]">نص الدعاء</span>
                  {entry.segments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isSegActive) {
                          onTogglePlay();
                        } else if (segTrackIndex >= 0) {
                          onPlayEntryFrom(entryTracks, segTrackIndex);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{isSegActive && isPlaying ? 'إيقاف الدعاء' : 'استماع للدعاء'}</span>
                    </button>
                  )}
                </div>
                <p
                  className="font-quran text-[var(--ink)] text-justify"
                  style={{ fontSize: `${Math.max(19, fontSize - 2)}px`, lineHeight: 2.05 }}
                >
                  {segment.text}
                </p>
              </div>
            );
          }

          const firstTrackIndex = entryTracks.findIndex((t) => t.segmentId === segment.id);
          const isAnyAyahInSegActive = isThisEntryActive && activeTrack?.segmentId === segment.id;
          const isTafsirOpen = Boolean(openTafsirSegs[segment.id]);
          const isTafsirLoading = Boolean(loadingTafsirSegs[segment.id]);
          const tafsirError = tafsirErrors[segment.id];
          const surahTafsir = tafsirBySurah[segment.surah];

          return (
            <div key={segment.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                <span>
                  سورة {segment.surahName} ·{' '}
                  {segment.from === segment.to
                    ? `الآية ${toArabicDigits(segment.from)}`
                    : `الآيات ${toArabicDigits(segment.from)}–${toArabicDigits(segment.to)}`}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleTafsir(segment.id, segment.surah)}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isTafsirOpen
                        ? 'text-[var(--accent)] underline'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--accent)]'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{isTafsirOpen ? 'إخفاء التفسير الميسر' : 'التفسير الميسر'}</span>
                  </button>

                  {entry.segments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isAnyAyahInSegActive) {
                          onTogglePlay();
                        } else if (firstTrackIndex >= 0) {
                          onPlayEntryFrom(entryTracks, firstTrackIndex);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{isAnyAyahInSegActive && isPlaying ? 'إيقاف التلاوة' : 'استماع للسورة'}</span>
                    </button>
                  )}
                </div>
              </div>

              {segment.basmalah && (
                <p
                  className="font-quran text-center text-[var(--accent)] pb-1"
                  style={{ fontSize: `${Math.max(20, fontSize - 3)}px`, lineHeight: 1.9 }}
                >
                  بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
                </p>
              )}

              <p
                className="font-quran text-[var(--ink)] text-justify"
                style={{ fontSize: `${fontSize}px`, lineHeight: 2.25 }}
              >
                {segment.ayahs.map((ayah) => {
                  const trackIdx = firstTrackIndex;
                  const isAyahActive =
                    isThisEntryActive &&
                    activeTrack?.kind === 'ayah' &&
                    activeTrack.segmentId === segment.id;

                  return (
                    <span
                      key={`${segment.id}-${ayah.surah}-${ayah.ayah}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (isAyahActive) {
                          onTogglePlay();
                        } else if (trackIdx >= 0) {
                          onPlayEntryFrom(entryTracks, trackIdx);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (isAyahActive) {
                            onTogglePlay();
                          } else if (trackIdx >= 0) {
                            onPlayEntryFrom(entryTracks, trackIdx);
                          }
                        }
                      }}
                      title={`اضغط للاستماع إلى سورة ${ayah.surahName} كاملة`}
                      className={`rounded-md px-1 py-0.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                        isAyahActive
                          ? 'bg-[var(--accent-soft)] text-[var(--ink)]'
                          : 'hover:bg-[var(--surface)]'
                      }`}
                    >
                      {ayah.text}
                      <span className="ayah-end-ornament">{toArabicDigits(ayah.ayah)}</span>{' '}
                    </span>
                  );
                })}
              </p>

              {/* Inline Tafsir Al-Muyassar Panel for Quranic Ayahs in Folder Entries */}
              {isTafsirOpen && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>التفسير الميسر · سورة {segment.surahName}</span>
                  </div>

                  {isTafsirLoading ? (
                    <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] py-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                      <span>جارٍ تحميل التفسير الميسر...</span>
                    </div>
                  ) : tafsirError ? (
                    <p className="text-xs text-[var(--ink-secondary)]">{tafsirError}</p>
                  ) : (
                    <div className="space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {segment.ayahs.map((ayah) => {
                        const text = surahTafsir?.[ayah.ayah];
                        if (!text) {
                          return null;
                        }
                        return (
                          <p key={`tafsir-${segment.id}-${ayah.ayah}`}>
                            <span className="inline-flex items-center font-semibold text-[var(--accent)] ml-1.5 tabular-nums">
                              ﴿{toArabicDigits(ayah.ayah)}﴾
                            </span>
                            {text}
                          </p>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {segment.afterText && (
                <p
                  className="font-quran text-[var(--ink-secondary)] pr-1"
                  style={{ fontSize: `${Math.max(18, fontSize - 5)}px`, lineHeight: 1.9 }}
                >
                  {segment.afterText}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </article>
  );
}
