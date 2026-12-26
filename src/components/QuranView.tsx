import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { SURAHS } from '../data/surahs';
import { buildTrackForSurah } from '../data/entries';
import type {
  PlaybackTrack,
  QuranFont,
  Reciter,
  SurahAyah,
  SurahMeta,
  ThemeMode,
} from '../types/content';
import { IslamicRosette, ManuscriptDivider } from './IslamicOrnament';
import { stripTashkeel, toArabicDigits } from '../utils/arabic';
import { fetchSurahTafsir, getCachedSurahTafsir } from '../utils/tafsir';

interface QuranViewProps {
  reciters: Reciter[];
  selectedReciterId: string;
  onSelectReciter: (id: string) => void;
  fontSize: number;
  onChangeFontSize: (size: number) => void;
  quranFont: QuranFont;
  onChangeQuranFont: (font: QuranFont) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  activeTrack: PlaybackTrack | null;
  isPlaying: boolean;
  isLoading: boolean;
  onPlaySurahQueue: (queue: PlaybackTrack[], startIndex: number) => void;
  onTogglePlay: () => void;
}

const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const LAST_SURAH_KEY = 'dawa_mubaraka_last_surah';
const SHOW_TAFSIR_KEY = 'dawa_mubaraka_show_tafsir';

export function QuranView({
  reciters,
  selectedReciterId,
  onSelectReciter,
  fontSize,
  onChangeFontSize,
  quranFont,
  onChangeQuranFont,
  theme,
  onChangeTheme,
  activeTrack,
  isPlaying,
  isLoading,
  onPlaySurahQueue,
  onTogglePlay,
}: QuranViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'مكية' | 'مدنية'>('all');
  const [openSurahNumber, setOpenSurahNumber] = useState<number | null>(null);
  const [ayahs, setAyahs] = useState<SurahAyah[]>([]);
  const [loadingText, setLoadingText] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);

  const [showTafsir, setShowTafsir] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SHOW_TAFSIR_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [tafsirMap, setTafsirMap] = useState<Record<number, string> | null>(null);
  const [loadingTafsir, setLoadingTafsir] = useState(false);
  const [tafsirError, setTafsirError] = useState<string | null>(null);
  const [selectedAyahNum, setSelectedAyahNum] = useState<number | null>(null);

  const [lastReadSurahNum, setLastReadSurahNum] = useState<number | null>(() => {
    try {
      const val = Number(window.localStorage.getItem(LAST_SURAH_KEY));
      return Number.isInteger(val) && val >= 1 && val <= 114 ? val : null;
    } catch {
      return null;
    }
  });

  const surahCacheRef = useRef<Map<number, SurahAyah[]>>(new Map());
  const currentReciter = reciters.find((r) => r.id === selectedReciterId) ?? reciters[0];

  const openSurah: SurahMeta | null = useMemo(
    () => (openSurahNumber ? SURAHS.find((s) => s.number === openSurahNumber) ?? null : null),
    [openSurahNumber],
  );

  const lastReadSurah: SurahMeta | null = useMemo(
    () => (lastReadSurahNum ? SURAHS.find((s) => s.number === lastReadSurahNum) ?? null : null),
    [lastReadSurahNum],
  );

  // Persist showTafsir preference
  useEffect(() => {
    try {
      window.localStorage.setItem(SHOW_TAFSIR_KEY, showTafsir ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  }, [showTafsir]);

  // Persist lastReadSurah
  useEffect(() => {
    if (!openSurahNumber) {
      return;
    }
    setLastReadSurahNum(openSurahNumber);
    try {
      window.localStorage.setItem(LAST_SURAH_KEY, String(openSurahNumber));
    } catch {
      // ignore storage errors
    }
  }, [openSurahNumber]);

  // Fetch Surah Uthmani text
  useEffect(() => {
    if (!openSurahNumber) {
      return;
    }

    setSelectedAyahNum(null);
    setTafsirError(null);
    setTafsirMap(getCachedSurahTafsir(openSurahNumber) ?? null);

    const cached = surahCacheRef.current.get(openSurahNumber);
    if (cached) {
      setAyahs(cached);
      setTextError(null);
      setLoadingText(false);
      return;
    }

    const controller = new AbortController();
    setLoadingText(true);
    setTextError(null);
    setAyahs([]);

    fetch(`https://api.alquran.cloud/v1/surah/${openSurahNumber}/quran-uthmani`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error('تعذر تحميل نص السورة');
        }
        return res.json() as Promise<{
          data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
        }>;
      })
      .then((json) => {
        const list = json.data?.ayahs;
        if (!Array.isArray(list) || list.length === 0) {
          throw new Error('بيانات السورة غير مكتملة');
        }
        const cleaned = list.map((a, idx) => {
          let txt = a.text;
          if (idx === 0 && openSurahNumber !== 1 && openSurahNumber !== 9) {
            txt = txt.replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '').trim();
          }
          return { numberInSurah: a.numberInSurah, text: txt };
        });
        surahCacheRef.current.set(openSurahNumber, cleaned);
        setAyahs(cleaned);
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === 'AbortError') {
          return;
        }
        setTextError('تعذر تحميل نص السورة. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingText(false);
        }
      });

    return () => controller.abort();
  }, [openSurahNumber]);

  // Fetch Tafsir Al-Muyassar when requested (either full Surah toggle or tapping a single ayah)
  useEffect(() => {
    if (!openSurahNumber || (!showTafsir && selectedAyahNum === null)) {
      return;
    }
    const cached = getCachedSurahTafsir(openSurahNumber);
    if (cached) {
      setTafsirMap(cached);
      setTafsirError(null);
      setLoadingTafsir(false);
      return;
    }

    let cancelled = false;
    setLoadingTafsir(true);
    setTafsirError(null);

    fetchSurahTafsir(openSurahNumber)
      .then((map) => {
        if (!cancelled) {
          setTafsirMap(map);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTafsirError('تعذر تحميل التفسير الميسر الآن. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.');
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
  }, [openSurahNumber, showTafsir, selectedAyahNum]);

  const filteredSurahs = useMemo(() => {
    const q = stripTashkeel(searchQuery);
    return SURAHS.filter((s) => {
      if (typeFilter !== 'all' && s.revelationType !== typeFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        stripTashkeel(s.name).includes(q) ||
        stripTashkeel(s.fullName).includes(q) ||
        String(s.number) === q ||
        toArabicDigits(s.number) === searchQuery.trim()
      );
    });
  }, [searchQuery, typeFilter]);

  const handlePlaySurah = (surah: SurahMeta, textForFocus?: string) => {
    const isSame = activeTrack?.kind === 'ayah' && activeTrack.surah === surah.number;
    if (isSame) {
      onTogglePlay();
      return;
    }
    const queue = SURAHS.map((s) =>
      buildTrackForSurah(s, s.number === surah.number ? textForFocus : undefined),
    );
    onPlaySurahQueue(queue, surah.number - 1);
  };

  const handleOpenSurah = (num: number, withTafsir?: boolean) => {
    if (withTafsir !== undefined) {
      setShowTafsir(withTafsir);
    }
    setOpenSurahNumber(num);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopySurah = async () => {
    if (!openSurah || ayahs.length === 0) {
      return;
    }
    const body = ayahs
      .map((a) => {
        const line = `${a.text} ﴿${toArabicDigits(a.numberInSurah)}﴾`;
        const t = showTafsir && tafsirMap?.[a.numberInSurah];
        return t ? `${line}\nالتفسير الميسر: ${t}` : line;
      })
      .join(showTafsir ? '\n\n' : ' ');
    const header =
      openSurah.number !== 1 && openSurah.number !== 9
        ? `سورة ${openSurah.name}\n${BASMALAH}\n`
        : `سورة ${openSurah.name}\n`;
    try {
      await navigator.clipboard.writeText(`${header}${body}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleCopySingleAyah = async (ayah: SurahAyah) => {
    if (!openSurah) {
      return;
    }
    const t = tafsirMap?.[ayah.numberInSurah];
    const text = t
      ? `${ayah.text} ﴿${toArabicDigits(ayah.numberInSurah)}﴾\nسورة ${openSurah.name}\n\nالتفسير الميسر:\n${t}`
      : `${ayah.text} ﴿${toArabicDigits(ayah.numberInSurah)}﴾\nسورة ${openSurah.name}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAyah(ayah.numberInSurah);
      window.setTimeout(() => setCopiedAyah(null), 1600);
    } catch {
      setCopiedAyah(null);
    }
  };

  // Single Surah Reading, Listening & Tafsir Al-Muyassar View
  if (openSurah) {
    const isThisActive = activeTrack?.kind === 'ayah' && activeTrack.surah === openSurah.number;
    const prevSurah = openSurah.number > 1 ? SURAHS[openSurah.number - 2] : null;
    const nextSurah = openSurah.number < 114 ? SURAHS[openSurah.number] : null;
    const joinedText =
      ayahs.length > 0
        ? ayahs.map((a) => `${a.text} ﴿${toArabicDigits(a.numberInSurah)}﴾`).join(' ')
        : undefined;
    const selectedAyahObj =
      selectedAyahNum !== null
        ? ayahs.find((a) => a.numberInSurah === selectedAyahNum) ?? null
        : null;

    return (
      <section className="max-w-3xl mx-auto py-8 sm:py-10 space-y-6">
        {/* Back + Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setOpenSurahNumber(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>فهرس السور</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="اختر قارئاً من السودان"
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

            <select
              aria-label="نوع خط القرآن"
              value={quranFont}
              onChange={(e) => onChangeQuranFont(e.target.value as QuranFont)}
              className="h-9 px-2.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
              title="اختر نوع خط القرآن الكريم"
            >
              <option value="uthmani">خط عثماني</option>
              <option value="amiri">خط أميري</option>
              <option value="naskh">خط النسخ</option>
            </select>

            <div className="inline-flex items-center h-9 rounded-lg border border-[var(--border)] bg-[var(--canvas)] overflow-hidden">
              <button
                type="button"
                onClick={() => onChangeFontSize(Math.max(20, fontSize - 2))}
                className="w-8 h-full inline-flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface)] cursor-pointer"
                aria-label="تصغير الخط"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs text-[var(--ink-muted)] border-x border-[var(--border-subtle)]">
                ع
              </span>
              <button
                type="button"
                onClick={() => onChangeFontSize(Math.min(42, fontSize + 2))}
                className="w-8 h-full inline-flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface)] cursor-pointer"
                aria-label="تكبير الخط"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
              className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-xs text-[var(--ink)] hover:bg-[var(--surface)] cursor-pointer"
              title={theme === 'dark' ? 'الوضع النهاري الأبيض والأخضر' : 'الوضع الليلي'}
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-[var(--accent)]" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[var(--accent)]" />
              )}
              <span>{theme === 'dark' ? 'نهاري' : 'ليلي'}</span>
            </button>
          </div>
        </div>

        {/* Surah Title Frame */}
        <div className="text-center space-y-3 py-7 px-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/75">
          <p className="text-xs text-[var(--ink-muted)] tabular-nums">
            سورة رقم {toArabicDigits(openSurah.number)} · {openSurah.revelationType} · {toArabicDigits(openSurah.numberOfAyahs)} آية
          </p>
          <h2 className="font-quran text-4xl sm:text-5xl font-bold text-[var(--ink)]">
            سورة {openSurah.name}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            {currentReciter.name} · {currentReciter.riwayah}
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => handlePlaySurah(openSurah, joinedText)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent)] text-white dark:text-[#08150e] text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              {isThisActive && isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isThisActive && isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              <span>
                {isThisActive && isLoading
                  ? 'جارٍ التحميل...'
                  : isThisActive && isPlaying
                    ? 'إيقاف التلاوة'
                    : 'استماع للسورة كاملة'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowTafsir((v) => !v)}
              className={`h-10 px-4 inline-flex items-center gap-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                showTafsir
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] hover:bg-[var(--surface-elevated)]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>{showTafsir ? 'إخفاء التفسير الميسر' : 'التفسير الميسر'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopySurah}
              disabled={ayahs.length === 0}
              className="h-10 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-xs text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer disabled:opacity-45"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{showTafsir ? 'نسخ بالتفسير' : 'نسخ السورة'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Full Uthmani Text + Tafsir Al-Muyassar */}
        {loadingText ? (
          <div className="py-20 flex flex-col items-center gap-3 text-[var(--ink-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
            <p className="text-sm">جارٍ تحميل آيات السورة...</p>
          </div>
        ) : textError ? (
          <div className="py-16 text-center space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/50 px-6">
            <p className="text-sm text-[var(--ink)] font-medium">{textError}</p>
            <button
              type="button"
              onClick={() => {
                const n = openSurahNumber;
                setOpenSurahNumber(null);
                window.setTimeout(() => setOpenSurahNumber(n), 10);
              }}
              className="px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-xs font-medium hover:bg-[var(--surface)] cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : showTafsir ? (
          <div className="space-y-4">
            {openSurah.number !== 1 && openSurah.number !== 9 && (
              <p
                className="font-quran text-center text-[var(--accent)] py-2"
                style={{ fontSize: `${Math.max(22, fontSize - 2)}px`, lineHeight: 1.9 }}
              >
                {BASMALAH}
              </p>
            )}

            {tafsirError && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
                {tafsirError}
              </div>
            )}

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {ayahs.map((ayah) => {
                const tafsirText = tafsirMap?.[ayah.numberInSurah];
                return (
                  <article key={ayah.numberInSurah} className="py-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <p
                        className="font-quran text-[var(--ink)] text-justify flex-1"
                        style={{ fontSize: `${fontSize}px`, lineHeight: 2.2 }}
                      >
                        {ayah.text}
                        <span className="ayah-end-ornament">
                          {toArabicDigits(ayah.numberInSurah)}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopySingleAyah(ayah)}
                        className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface)] shrink-0 mt-1 cursor-pointer"
                        title="نسخ الآية مع التفسير"
                        aria-label={`نسخ الآية ${toArabicDigits(ayah.numberInSurah)}`}
                      >
                        {copiedAyah === ayah.numberInSurah ? (
                          <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] px-4 py-3.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent)]">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>التفسير الميسر</span>
                      </div>
                      {loadingTafsir && !tafsirText ? (
                        <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] py-1">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                          <span>جارٍ تحميل التفسير...</span>
                        </div>
                      ) : tafsirText ? (
                        <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                          {tafsirText}
                        </p>
                      ) : (
                        <p className="text-xs text-[var(--ink-muted)]">
                          غير متاح حالياً لهذه الآية.
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="py-4 space-y-6">
            <p className="text-center text-xs text-[var(--ink-muted)]">
              اضغط على أي آية لعرض تفسيرها الميسر مباشرةً، أو فعّل زر «التفسير الميسر» أعلى السورة.
            </p>

            {openSurah.number !== 1 && openSurah.number !== 9 && (
              <p
                className="font-quran text-center text-[var(--accent)]"
                style={{ fontSize: `${Math.max(22, fontSize - 2)}px`, lineHeight: 1.9 }}
              >
                {BASMALAH}
              </p>
            )}

            <p
              className="font-quran text-[var(--ink)] text-justify"
              style={{ fontSize: `${fontSize}px`, lineHeight: 2.35 }}
            >
              {ayahs.map((ayah) => {
                const isSelected = selectedAyahNum === ayah.numberInSurah;
                return (
                  <span
                    key={ayah.numberInSurah}
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      setSelectedAyahNum((prev) =>
                        prev === ayah.numberInSurah ? null : ayah.numberInSurah,
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedAyahNum((prev) =>
                          prev === ayah.numberInSurah ? null : ayah.numberInSurah,
                        );
                      }
                    }}
                    title="اضغط لعرض التفسير الميسر للآية"
                    className={`rounded-md px-0.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent-soft)] text-[var(--ink)]'
                        : 'hover:bg-[var(--surface)]'
                    }`}
                  >
                    {ayah.text}
                    <span className="ayah-end-ornament">
                      {toArabicDigits(ayah.numberInSurah)}
                    </span>{' '}
                  </span>
                );
              })}
            </p>

            {/* Inline Single-Ayah Tafsir Al-Muyassar Box */}
            {selectedAyahObj && (
              <div
                className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--surface)] p-5 space-y-3"
                role="region"
                aria-label="التفسير الميسر للآية المحددة"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                    <BookOpen className="w-4 h-4" />
                    <span>
                      التفسير الميسر · سورة {openSurah.name} · الآية{' '}
                      {toArabicDigits(selectedAyahObj.numberInSurah)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopySingleAyah(selectedAyahObj)}
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--canvas)] cursor-pointer"
                      aria-label="نسخ الآية والتفسير"
                    >
                      {copiedAyah === selectedAyahObj.numberInSurah ? (
                        <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedAyahNum(null)}
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--canvas)] cursor-pointer"
                      aria-label="إغلاق التفسير"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="font-quran text-xl leading-[2] text-[var(--ink)]">
                  {selectedAyahObj.text}{' '}
                  <span className="ayah-end-ornament">
                    {toArabicDigits(selectedAyahObj.numberInSurah)}
                  </span>
                </p>

                {loadingTafsir ? (
                  <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] py-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                    <span>جارٍ تحميل التفسير الميسر...</span>
                  </div>
                ) : tafsirError ? (
                  <p className="text-xs text-[var(--ink-secondary)]">{tafsirError}</p>
                ) : (
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                    {tafsirMap?.[selectedAyahObj.numberInSurah] ??
                      'غير متاح حالياً لهذه الآية.'}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <ManuscriptDivider />

        {/* Prev / Next Surah */}
        <div className="flex items-center justify-between gap-4 pb-6">
          {prevSurah ? (
            <button
              type="button"
              onClick={() => handleOpenSurah(prevSurah.number)}
              className="inline-flex items-center gap-2 text-right group cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 text-[var(--accent)]" />
              <span>
                <span className="block text-xs text-[var(--ink-muted)]">السورة السابقة</span>
                <span className="text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                  سورة {prevSurah.name}
                </span>
              </span>
            </button>
          ) : (
            <div />
          )}

          {nextSurah ? (
            <button
              type="button"
              onClick={() => handleOpenSurah(nextSurah.number)}
              className="inline-flex items-center gap-2 text-left group cursor-pointer"
            >
              <span>
                <span className="block text-xs text-[var(--ink-muted)]">السورة التالية</span>
                <span className="text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                  سورة {nextSurah.name}
                </span>
              </span>
              <ChevronLeft className="w-4 h-4 text-[var(--accent)]" />
            </button>
          ) : (
            <div />
          )}
        </div>
      </section>
    );
  }

  // All 114 Surahs Index View
  return (
    <section className="max-w-5xl mx-auto py-8 sm:py-10 space-y-8">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium text-[var(--accent)] tabular-nums">
            ١١٤ سورة كاملة · التفسير الميسر · قرّاء جمهورية السودان فقط
          </p>
          <IslamicRosette className="w-7 h-7 text-[var(--accent)] opacity-80 shrink-0" />
        </div>
        <h1 className="font-quran text-3xl sm:text-4xl lg:text-[2.7rem] font-bold text-[var(--ink)] leading-[1.3]">
          القرآن الكريم والتفسير الميسر
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-2xl leading-relaxed">
          اقرأ سور القرآن الكريم بالرسم العثماني مع التفسير الميسر لكل آية، واستمع بصوت نخبة قرّاء جمهورية السودان. تُحفظ السور وتفاسيرها تلقائياً للقراءة دون إنترنت.
        </p>
      </div>

      {/* Resume Last Read Surah */}
      {lastReadSurah && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-medium text-[var(--accent)]">متابعة القراءة</p>
            <p className="font-quran text-2xl font-bold text-[var(--ink)] truncate">
              سورة {lastReadSurah.name}
            </p>
            <p className="text-xs text-[var(--ink-muted)] tabular-nums">
              {lastReadSurah.revelationType} · {toArabicDigits(lastReadSurah.numberOfAyahs)} آية
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenSurah(lastReadSurah.number, false)}
              className="h-9 px-4 rounded-lg bg-[var(--accent)] text-white dark:text-[#08150e] text-xs font-medium hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              فتح السورة
            </button>
            <button
              type="button"
              onClick={() => handleOpenSurah(lastReadSurah.number, true)}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>بالتفسير الميسر</span>
            </button>
          </div>
        </div>
      )}

      {/* Sudanese Reciters Strip */}
      <div className="space-y-3 border-y border-[var(--border)] py-5">
        <p className="text-xs font-medium text-[var(--ink-muted)]">
          اختر القارئ (من جمهورية السودان فقط)
        </p>
        <div className="flex flex-wrap gap-2">
          {reciters.map((r) => {
            const active = r.id === selectedReciterId;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectReciter(r.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer text-right ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white dark:text-[#08150e]'
                    : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
                }`}
              >
                <span className="block whitespace-nowrap">{r.name}</span>
                <span
                  className={`block text-[11px] font-normal whitespace-nowrap ${
                    active ? 'opacity-90' : 'opacity-75'
                  }`}
                >
                  {r.riwayah}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[var(--accent)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم السورة أو رقمها (مثال: البقرة، الكهف، ٣٦)..."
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

        <div className="inline-flex items-center p-1 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)]">
          {(['all', 'مكية', 'مدنية'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === t
                  ? 'bg-[var(--accent)] text-white dark:text-[#08150e]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {t === 'all' ? 'الكل' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Clean Surah Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 border-t border-[var(--border)]">
        {filteredSurahs.map((surah) => {
          const isThisActive = activeTrack?.kind === 'ayah' && activeTrack.surah === surah.number;
          return (
            <div
              key={surah.number}
              className={`flex items-center justify-between gap-3 py-4 border-b border-[var(--border-subtle)] transition-colors ${
                isThisActive ? 'bg-[var(--accent-soft)]/70 -mx-2 px-2 rounded-lg' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => handleOpenSurah(surah.number)}
                className="flex items-center gap-3 min-w-0 flex-1 text-right cursor-pointer group"
              >
                <span
                  className={`w-9 h-9 rounded-lg border text-xs font-semibold tabular-nums flex items-center justify-center shrink-0 transition-colors ${
                    isThisActive
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white dark:text-[#08150e]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--accent)] group-hover:border-[var(--accent)]'
                  }`}
                >
                  {toArabicDigits(surah.number)}
                </span>
                <span className="min-w-0">
                  <span className="font-quran text-xl font-bold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors block leading-tight truncate">
                    سورة {surah.name}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)] tabular-nums">
                    {surah.revelationType} · {toArabicDigits(surah.numberOfAyahs)} آية
                  </span>
                </span>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenSurah(surah.number, true)}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-transparent text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                  aria-label={`تفسير سورة ${surah.name}`}
                  title={`قراءة التفسير الميسر لسورة ${surah.name}`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handlePlaySurah(surah)}
                  className={`w-9 h-9 inline-flex items-center justify-center rounded-full shrink-0 transition-colors cursor-pointer ${
                    isThisActive
                      ? 'bg-[var(--accent)] text-white dark:text-[#08150e]'
                      : 'border border-[var(--border)] text-[var(--accent)] hover:bg-[var(--accent-soft)]'
                  }`}
                  aria-label={`استماع لسورة ${surah.name}`}
                  title={`استماع لسورة ${surah.name} بصوت ${currentReciter.name}`}
                >
                  {isThisActive && isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isThisActive && isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current mr-0.5" />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredSurahs.length === 0 && (
        <div className="py-16 text-center text-sm text-[var(--ink-muted)]">
          لا توجد سورة مطابقة للبحث.
        </div>
      )}
    </section>
  );
}
