import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUp,
  Bookmark,
  FolderOpen,
  Headphones,
  Menu,
  Minus,
  Moon,
  Play,
  Plus,
  Search,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { FOLDERS, FOLDER_MAP } from './data/folders';
import {
  ALL_ENTRIES,
  buildTrackForRadio,
  buildTrackForSurah,
  buildTracksForEntries,
  entryMatchesQuery,
} from './data/entries';
import { RECITERS, TTS_VOICES } from './data/reciters';
import { SURAHS } from './data/surahs';
import { RADIO_STATIONS } from './data/radios';
import type { NavSection, PlaybackTrack, QuranFont, ThemeMode, TtsVoice } from './types/content';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { EntryCard } from './components/EntryCard';
import { AudioDock } from './components/AudioDock';
import { SourceView } from './components/SourceView';
import { QuranView } from './components/QuranView';
import { RadioView } from './components/RadioView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RecitationFocusOverlay } from './components/RecitationFocusOverlay';
import { IslamicRosette, ManuscriptDivider } from './components/IslamicOrnament';
import { countEntryAyahs, toArabicDigits } from './utils/arabic';

const STORAGE_KEYS = {
  bookmarks: 'dawa_mubaraka_bookmarks',
  reciter: 'dawa_mubaraka_reciter',
  voice: 'dawa_mubaraka_tts_voice',
  theme: 'dawa_mubaraka_theme',
  fontSize: 'dawa_mubaraka_font_size',
  quranFont: 'dawa_mubaraka_quran_font',
};

const THEME_COLORS: Record<ThemeMode, string> = {
  light: '#0f6b3a',
  sepia: '#e4efe6',
  dark: '#09130d',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [navSection, setNavSection] = useState<NavSection>(() => {
    try {
      const sec = new URLSearchParams(window.location.search).get('section');
      const allowed: NavSection[] = ['quran', 'folders', 'duas', 'radio', 'bookmarks', 'source'];
      return sec && allowed.includes(sec as NavSection) ? (sec as NavSection) : 'folders';
    } catch {
      return 'folders';
    }
  });
  const [selectedFolderId, setSelectedFolderId] = useState<string>(FOLDERS[0].id);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [focusOpen, setFocusOpen] = useState<boolean>(false);
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 480);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const [bookmarks, setBookmarks] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.bookmarks, []),
  );
  const [selectedReciterId, setSelectedReciterId] = useState<string>(() => {
    const saved = loadJson<string>(STORAGE_KEYS.reciter, RECITERS[0].id);
    return RECITERS.some((r) => r.id === saved) ? saved : RECITERS[0].id;
  });
  const [selectedTtsVoice, setSelectedTtsVoice] = useState<TtsVoice['id']>(() =>
    loadJson<TtsVoice['id']>(STORAGE_KEYS.voice, 'Charon'),
  );
  const [theme, setTheme] = useState<ThemeMode>(() =>
    loadJson<ThemeMode>(STORAGE_KEYS.theme, 'light'),
  );
  const [fontSize, setFontSize] = useState<number>(() =>
    loadJson<number>(STORAGE_KEYS.fontSize, 28),
  );
  const [quranFont, setQuranFont] = useState<QuranFont>(() => {
    const saved = loadJson<string>(STORAGE_KEYS.quranFont, 'amiri');
    return saved === 'uthmani' || saved === 'amiri' || saved === 'naskh' ? saved : 'amiri';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-quran-font', quranFont);
    try {
      window.localStorage.setItem(STORAGE_KEYS.quranFont, JSON.stringify(quranFont));
    } catch {
      // ignore storage errors
    }
  }, [quranFont]);

  // Apply reading theme to documentElement and sync mobile status bar theme-color
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-sepia');
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'sepia') {
      root.classList.add('theme-sepia');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_COLORS[theme]);
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // ignore storage errors
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reciter, JSON.stringify(selectedReciterId));
    } catch {
      // ignore storage errors
    }
  }, [selectedReciterId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.voice, JSON.stringify(selectedTtsVoice));
    } catch {
      // ignore storage errors
    }
  }, [selectedTtsVoice]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.fontSize, JSON.stringify(fontSize));
    } catch {
      // ignore storage errors
    }
  }, [fontSize]);

  const currentReciter =
    RECITERS.find((r) => r.id === selectedReciterId) ?? RECITERS[0];

  const player = useAudioPlayer({
    reciter: currentReciter,
    ttsVoice: selectedTtsVoice,
  });

  const handleSelectReciter = (newReciterId: string) => {
    if (!RECITERS.some((r) => r.id === newReciterId)) {
      return;
    }
    setSelectedReciterId(newReciterId);
  };

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const folderCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const folder of FOLDERS) {
      map[folder.id] = 0;
    }
    for (const entry of ALL_ENTRIES) {
      map[entry.folderId] = (map[entry.folderId] ?? 0) + 1;
    }
    return map;
  }, []);

  const totalAyahCount = useMemo(
    () => ALL_ENTRIES.reduce((sum, entry) => sum + countEntryAyahs(entry.segments), 0),
    [],
  );

  const totalDuaCount = useMemo(
    () => ALL_ENTRIES.filter((e) => e.type === 'dua' || e.type === 'mixed').length,
    [],
  );

  const filteredEntries = useMemo(() => {
    let base = ALL_ENTRIES;
    const hasSearch = searchQuery.trim().length > 0;

    if (navSection === 'folders' && !hasSearch) {
      base = base.filter((e) => e.folderId === selectedFolderId);
    } else if (navSection === 'duas') {
      base = base.filter((e) => e.type === 'dua' || e.type === 'mixed');
    } else if (navSection === 'bookmarks') {
      base = base.filter((e) => bookmarks.includes(e.id));
    }

    if (hasSearch) {
      base = base.filter((e) => entryMatchesQuery(e, searchQuery));
    }
    return base;
  }, [navSection, selectedFolderId, searchQuery, bookmarks]);

  const activeFolder = FOLDER_MAP[selectedFolderId] ?? FOLDERS[0];

  const handlePlayViewQueue = () => {
    if (navSection === 'quran') {
      const queue = SURAHS.map((s) => buildTrackForSurah(s));
      player.playQueue(queue, 0);
      return;
    }
    if (navSection === 'radio') {
      const queue = RADIO_STATIONS.map((r) => buildTrackForRadio(r));
      player.playQueue(queue, 0);
      return;
    }
    const targetEntries = navSection === 'source' ? ALL_ENTRIES : filteredEntries;
    const queue = buildTracksForEntries(targetEntries);
    if (queue.length > 0) {
      player.playQueue(queue, 0);
    }
  };

  const handlePlayEntryFrom = (entryTracks: PlaybackTrack[], startIndex: number) => {
    const clickedEntryId = entryTracks[0]?.entryId;
    const viewIndex = filteredEntries.findIndex((e) => e.id === clickedEntryId);
    if (viewIndex >= 0) {
      const rest = buildTracksForEntries(filteredEntries.slice(viewIndex + 1));
      player.playQueue([...entryTracks, ...rest], startIndex);
    } else {
      player.playQueue(entryTracks, startIndex);
    }
  };

  const handleSelectNav = (section: NavSection) => {
    setNavSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectFolder = (folderId: string) => {
    setSelectedFolderId(folderId);
    setNavSection('folders');
    setSearchQuery('');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navLinks: Array<{ id: NavSection; label: string }> = [
    { id: 'quran', label: 'القرآن' },
    { id: 'folders', label: 'المجلدات' },
    { id: 'duas', label: 'الأدعية' },
    { id: 'radio', label: 'إذاعة ٢٤' },
    { id: 'bookmarks', label: 'المحفوظات' },
  ];

  const hasBottomDock = Boolean(player.currentTrack || player.error);

  const primaryCtaLabel =
    navSection === 'quran'
      ? 'تشغيل المصحف'
      : navSection === 'radio'
        ? 'بث السودان'
        : 'تشغيل الكل';

  const isPrimaryCtaDisabled =
    navSection !== 'source' &&
    navSection !== 'quran' &&
    navSection !== 'radio' &&
    filteredEntries.length === 0;

  const sectionHeading = (() => {
    if (searchQuery.trim().length > 0) {
      return {
        kicker: `نتائج البحث · ${toArabicDigits(filteredEntries.length)} نتيجة`,
        title: `البحث عن «${searchQuery.trim()}»`,
        subtitle: 'البحث يشمل جميع المجلدات والآيات والأدعية بدون اشتراط التشكيل.',
      };
    }
    if (navSection === 'duas') {
      return {
        kicker: `الأدعية والتحصينات · ${toArabicDigits(filteredEntries.length)} دعاءً ومقطعاً`,
        title: 'الأدعية المباركة',
        subtitle: 'اقرأ الأدعية المرتبة كما وردت في الدعوة المباركة واستمع إليها بقراءة عربية متأنية.',
      };
    }
    if (navSection === 'bookmarks') {
      return {
        kicker: `المكتبة الخاصة · ${toArabicDigits(bookmarks.length)} محفوظات`,
        title: 'المحفوظات',
        subtitle: 'المقاطع والآيات والأدعية التي حفظتها للرجوع إليها سريعاً.',
      };
    }
    return {
      kicker: `المجلد ${toArabicDigits(activeFolder.number)} · ${activeFolder.pagesLabel} · ${toArabicDigits(filteredEntries.length)} مقاطع`,
      title: activeFolder.title,
      subtitle: activeFolder.subtitle,
    };
  })();

  return (
    <div className={`min-h-screen bg-[var(--canvas)] text-[var(--ink)] ${hasBottomDock ? 'pb-24' : 'pb-12'}`}>
      {/* Top Bar Contract: Single wordmark — 5 nav links — 1 primary action */}
      <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)] bg-[var(--canvas)]/95 backdrop-blur-md border-t-[3px] border-t-[var(--accent)] border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6 sm:gap-8">
          {/* Zone 1: Brand wordmark only */}
          <button
            type="button"
            onClick={() => handleSelectNav('folders')}
            className="font-quran text-2xl font-bold text-[var(--accent)] whitespace-nowrap shrink-0 cursor-pointer hover:text-[var(--accent-hover)] transition-colors"
          >
            الدعوة المباركة
          </button>

          {/* Zone 2: Navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="التنقل الرئيسي">
            {navLinks.map((link) => {
              const active = navSection === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleSelectNav(link.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-[var(--ink)] border-[var(--accent)]'
                      : 'text-[var(--ink-muted)] border-transparent hover:text-[var(--ink)]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action + mobile menu trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePlayViewQueue}
              disabled={isPrimaryCtaDisabled}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[var(--accent)] text-white dark:text-[#08150e] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{primaryCtaLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink)] cursor-pointer"
              aria-label="القائمة"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--border)] bg-[var(--canvas)] px-4 py-4 space-y-4 max-h-[75vh] overflow-y-auto">
            <div className="flex flex-wrap items-center gap-2">
              {navLinks.map((link) => {
                const active = navSection === link.id;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => handleSelectNav(link.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-white dark:text-[#08150e]'
                        : 'bg-[var(--surface)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleSelectNav('source')}
                className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  navSection === 'source'
                    ? 'bg-[var(--accent)] text-white dark:text-[#08150e]'
                    : 'bg-[var(--surface)] text-[var(--ink-secondary)]'
                }`}
              >
                المصدر
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="px-3 py-1.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] text-xs font-medium text-[var(--ink)] cursor-pointer"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[var(--bronze)]" />
                    <span>الوضع النهاري</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>الوضع الليلي</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-3 border-t border-[var(--border)] space-y-1">
              <p className="text-xs font-medium text-[var(--ink-muted)] px-2 pb-1">المجلدات</p>
              {FOLDERS.map((folder) => {
                const isActive = navSection === 'folders' && selectedFolderId === folder.id;
                return (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => handleSelectFolder(folder.id)}
                    className={`w-full text-right px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 text-sm transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface)]'
                    }`}
                  >
                    <span className="truncate">
                      {toArabicDigits(folder.number)}. {folder.shortTitle}
                    </span>
                    <span className="text-xs text-[var(--ink-muted)] tabular-nums whitespace-nowrap shrink-0">
                      {folder.pagesLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {navSection === 'source' ? (
        <main>
          <SourceView />
        </main>
      ) : navSection === 'quran' ? (
        <main className="max-w-6xl mx-auto px-4 sm:px-6">
          <QuranView
            reciters={RECITERS}
            selectedReciterId={selectedReciterId}
            onSelectReciter={handleSelectReciter}
            fontSize={fontSize}
            onChangeFontSize={setFontSize}
            quranFont={quranFont}
            onChangeQuranFont={setQuranFont}
            theme={theme}
            onChangeTheme={setTheme}
            activeTrack={player.currentTrack}
            isPlaying={player.isPlaying}
            isLoading={player.isLoading}
            onPlaySurahQueue={player.playQueue}
            onTogglePlay={player.togglePlayPause}
          />
          <footer className="mt-10 pt-6 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-muted)] flex flex-wrap items-center justify-between gap-3">
            <span>القرآن الكريم كاملاً · تلاوات قراء جمهورية السودان</span>
            <div className="flex flex-wrap items-center gap-4">
              <PWAInstallButton
                variant="link"
                label="تحميل: Android · iPhone · Windows"
                alwaysVisible
              />
              <button
                type="button"
                onClick={() => handleSelectNav('source')}
                className="hover:text-[var(--ink)] underline cursor-pointer whitespace-nowrap shrink-0"
              >
                المصدر والنسخة الأصلية
              </button>
            </div>
          </footer>
        </main>
      ) : navSection === 'radio' ? (
        <main className="max-w-6xl mx-auto px-4 sm:px-6">
          <RadioView
            activeTrack={player.currentTrack}
            isPlaying={player.isPlaying}
            isLoading={player.isLoading}
            onPlayRadioQueue={player.playQueue}
            onTogglePlay={player.togglePlayPause}
          />
          <footer className="mt-10 pt-6 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-muted)] flex flex-wrap items-center justify-between gap-3">
            <span>إذاعات القرآن الكريم المباشرة على مدار ٢٤ ساعة</span>
            <div className="flex flex-wrap items-center gap-4">
              <PWAInstallButton
                variant="link"
                label="تحميل: Android · iPhone · Windows"
                alwaysVisible
              />
              <button
                type="button"
                onClick={() => handleSelectNav('source')}
                className="hover:text-[var(--ink)] underline cursor-pointer whitespace-nowrap shrink-0"
              >
                المصدر والنسخة الأصلية
              </button>
            </div>
          </footer>
        </main>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:grid lg:grid-cols-[290px_minmax(0,1fr)] lg:gap-12">
          {/* Desktop Folder Sidebar */}
          <aside className="hidden lg:block py-10">
            <div className="sticky top-24 space-y-8">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-muted)] px-3">
                  <FolderOpen className="w-3.5 h-3.5 text-[var(--bronze)]" />
                  <span>فهرس المجلدات</span>
                </div>

                <nav className="space-y-1" aria-label="المجلدات">
                  {FOLDERS.map((folder) => {
                    const isActive =
                      navSection === 'folders' &&
                      !searchQuery.trim() &&
                      selectedFolderId === folder.id;
                    return (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => handleSelectFolder(folder.id)}
                        className={`w-full text-right px-3 py-2.5 rounded-lg transition-colors cursor-pointer group ${
                          isActive
                            ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface)]/60 hover:text-[var(--ink)]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm leading-snug truncate">
                            <span
                              className={`tabular-nums ml-2 ${
                                isActive ? 'text-[var(--accent)]' : 'text-[var(--bronze)]'
                              }`}
                            >
                              {toArabicDigits(folder.number)}.
                            </span>
                            {folder.shortTitle}
                          </span>
                          <span className="text-xs text-[var(--ink-muted)] tabular-nums whitespace-nowrap shrink-0">
                            {toArabicDigits(folderCounts[folder.id] ?? 0)}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--ink-muted)] mt-0.5 pr-5 tabular-nums">
                          {folder.pagesLabel}
                        </p>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="border-t border-[var(--border)] pt-6 px-3 space-y-3">
                <p className="text-xs font-semibold text-[var(--ink)]">تحميل التطبيق</p>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  ثبّت «الدعوة المباركة» على <span dir="ltr">Android</span> و{' '}
                  <span dir="ltr">iPhone</span> و <span dir="ltr">Windows</span> ليعمل كتطبيق مستقل حتى دون إنترنت.
                </p>
                <PWAInstallButton alwaysVisible label="تحميل لجميع الأجهزة" />
              </div>

              <div className="border-t border-[var(--border)] pt-6 px-3 space-y-2 text-xs text-[var(--ink-muted)]">
                <p className="font-medium text-[var(--ink-secondary)]">إحصاء المحتوى</p>
                <p className="tabular-nums">
                  {toArabicDigits(FOLDERS.length)} مجلدات · {toArabicDigits(totalAyahCount)} آية · {toArabicDigits(totalDuaCount)} دعاءً ومقطعاً
                </p>
                <p className="tabular-nums">
                  {toArabicDigits(RECITERS.length)} تلاوات سودانية · {toArabicDigits(SURAHS.length)} سورة بالتفسير الميسر · {toArabicDigits(RADIO_STATIONS.length)} إذاعة
                </p>
              </div>
            </div>
          </aside>

          {/* Main Reading & Listening Column */}
          <main className="py-8 sm:py-10 min-w-0">
            <div className="max-w-3xl">
              {/* Quiet Editorial Hero / Active Section Header */}
              <section className="space-y-4 pb-8">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                    {sectionHeading.kicker}
                  </p>
                  <IslamicRosette className="w-7 h-7 text-[var(--bronze)] opacity-80 shrink-0" />
                </div>

                <h1
                  className="font-quran text-3xl sm:text-4xl lg:text-[2.6rem] font-bold text-[var(--ink)] leading-[1.35]"
                  style={{ textWrap: 'balance' }}
                >
                  {sectionHeading.title}
                </h1>

                <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed max-w-2xl">
                  {sectionHeading.subtitle}
                </p>

                {/* Primary Listening Trigger & Install App */}
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePlayViewQueue}
                    disabled={filteredEntries.length === 0}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent)] text-white dark:text-[#08150e] text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
                  >
                    <Headphones className="w-4 h-4" />
                    <span>
                      {navSection === 'folders' && !searchQuery.trim()
                        ? 'استماع للمجلد كاملاً'
                        : 'استماع متواصل للمقاطع'}
                    </span>
                  </button>

                  <div className="lg:hidden">
                    <PWAInstallButton />
                  </div>

                  {navSection === 'folders' && !searchQuery.trim() && (
                    <span className="text-xs text-[var(--ink-muted)]">
                      القارئ: {currentReciter.name}
                    </span>
                  )}
                </div>

                {/* Compact horizontal folder bar on mobile/tablet */}
                <div className="lg:hidden -mx-4 px-4 pt-3 overflow-x-auto">
                  <div className="flex items-center gap-2 min-w-max pb-1">
                    {FOLDERS.map((folder) => {
                      const isActive =
                        navSection === 'folders' &&
                        !searchQuery.trim() &&
                        selectedFolderId === folder.id;
                      return (
                        <button
                          key={folder.id}
                          type="button"
                          onClick={() => handleSelectFolder(folder.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                            isActive
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          {toArabicDigits(folder.number)}. {folder.shortTitle}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Workspace Reading Toolbar: Search, Sudanese Reciters, Font Size, Day/Sepia/Night */}
              <div className="py-4 border-y border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-[var(--accent)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث في الآيات أو الأدعية أو السور..."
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

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label htmlFor="toolbar-reciter" className="sr-only">
                    القارئ
                  </label>
                  <select
                    id="toolbar-reciter"
                    value={selectedReciterId}
                    onChange={(e) => handleSelectReciter(e.target.value)}
                    className="h-10 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-xs text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer max-w-[220px]"
                    title="اختر قارئاً من جمهورية السودان"
                  >
                    {RECITERS.map((reciter) => (
                      <option key={reciter.id} value={reciter.id}>
                        {reciter.name}
                      </option>
                    ))}
                  </select>

                  <label htmlFor="toolbar-quran-font" className="sr-only">
                    نوع خط القرآن
                  </label>
                  <select
                    id="toolbar-quran-font"
                    value={quranFont}
                    onChange={(e) => setQuranFont(e.target.value as QuranFont)}
                    className="h-10 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-xs text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                    title="اختر نوع خط القرآن الكريم"
                  >
                    <option value="uthmani">خط عثماني</option>
                    <option value="amiri">خط أميري</option>
                    <option value="naskh">خط النسخ</option>
                  </select>

                  {/* Font size controls */}
                  <div className="inline-flex items-center h-10 rounded-lg border border-[var(--border)] bg-[var(--canvas)] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.max(20, s - 2))}
                      className="w-8 h-full inline-flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                      aria-label="تصغير الخط"
                      title="تصغير الخط"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2 text-xs text-[var(--ink-muted)] tabular-nums border-x border-[var(--border-subtle)]">
                      ع
                    </span>
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.min(40, s + 2))}
                      className="w-8 h-full inline-flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                      aria-label="تكبير الخط"
                      title="تكبير الخط"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Reading & Recitation Theme selector (أبيض / هادئ / ليلي) */}
                  <div
                    className="inline-flex items-center h-10 p-1 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)]"
                    role="group"
                    aria-label="ألوان القراءة"
                  >
                    <button
                      type="button"
                      onClick={() => setTheme('light')}
                      className={`h-full px-2.5 rounded-md text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                        theme === 'light'
                          ? 'bg-[var(--accent)] text-white font-medium shadow-xs'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                      title="الوضع الأبيض والأخضر"
                    >
                      <Sun className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">أبيض</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme('sepia')}
                      className={`h-full px-2.5 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        theme === 'sepia'
                          ? 'bg-[#0d5c32] text-white font-medium shadow-xs'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                      title="أخضر هادئ مريح للعين"
                    >
                      هادئ
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme('dark')}
                      className={`h-full px-2.5 rounded-md text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                        theme === 'dark'
                          ? 'bg-[#103020] text-[#34d399] font-medium shadow-xs'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                      title="الوضع الليلي"
                    >
                      <Moon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">ليلي</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Sudanese full-Surah playback note */}
              <p className="pt-3 text-xs text-[var(--ink-muted)] leading-relaxed">
                التلاوة المختارة (جمهورية السودان): <strong className="font-medium text-[var(--ink-secondary)]">{currentReciter.name}</strong> · {currentReciter.riwayah} · {currentReciter.style}.
              </p>

              {/* Entries List */}
              {filteredEntries.length === 0 ? (
                <div className="py-20 text-center space-y-3">
                  <div className="flex justify-center text-[var(--ink-muted)]">
                    {navSection === 'bookmarks' ? (
                      <Bookmark className="w-8 h-8 opacity-50" />
                    ) : (
                      <Search className="w-8 h-8 opacity-50" />
                    )}
                  </div>
                  <p className="text-base font-medium text-[var(--ink)]">
                    {navSection === 'bookmarks' && !searchQuery.trim()
                      ? 'لا توجد محفوظات بعد'
                      : 'لم يُعثر على نتائج مطابقة'}
                  </p>
                  <p className="text-sm text-[var(--ink-muted)]">
                    {navSection === 'bookmarks' && !searchQuery.trim()
                      ? 'اضغط على أيقونة الحفظ بجانب أي آية أو دعاء لإضافته هنا.'
                      : 'جرّب البحث باسم السورة أو بكلمة أخرى من الدعاء.'}
                  </p>
                </div>
              ) : (
                <div>
                  {filteredEntries.map((entry, idx) => (
                    <EntryCard
                      key={entry.id}
                      entry={entry}
                      indexInView={idx}
                      folderName={FOLDER_MAP[entry.folderId]?.shortTitle}
                      showFolderName={
                        navSection !== 'folders' || searchQuery.trim().length > 0
                      }
                      fontSize={fontSize}
                      isBookmarked={bookmarks.includes(entry.id)}
                      onToggleBookmark={toggleBookmark}
                      activeTrack={player.currentTrack}
                      isPlaying={player.isPlaying}
                      isLoading={player.isLoading}
                      onPlayEntryFrom={handlePlayEntryFrom}
                      onTogglePlay={player.togglePlayPause}
                    />
                  ))}
                </div>
              )}

              {/* Folder Sequential Navigation */}
              {navSection === 'folders' && !searchQuery.trim() && (
                <div className="pt-10 space-y-8">
                  <ManuscriptDivider />
                  <div className="flex items-center justify-between gap-4">
                    {(() => {
                      const idx = FOLDERS.findIndex((f) => f.id === selectedFolderId);
                      const prevFolder = idx > 0 ? FOLDERS[idx - 1] : null;
                      const nextFolder = idx < FOLDERS.length - 1 ? FOLDERS[idx + 1] : null;
                      return (
                        <>
                          {prevFolder ? (
                            <button
                              type="button"
                              onClick={() => handleSelectFolder(prevFolder.id)}
                              className="text-right group cursor-pointer"
                            >
                              <span className="block text-xs text-[var(--ink-muted)]">المجلد السابق</span>
                              <span className="text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                                {toArabicDigits(prevFolder.number)}. {prevFolder.shortTitle}
                              </span>
                            </button>
                          ) : (
                            <div />
                          )}

                          {nextFolder ? (
                            <button
                              type="button"
                              onClick={() => handleSelectFolder(nextFolder.id)}
                              className="text-left group cursor-pointer"
                            >
                              <span className="block text-xs text-[var(--ink-muted)]">المجلد التالي</span>
                              <span className="text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                                {toArabicDigits(nextFolder.number)}. {nextFolder.shortTitle}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSelectNav('source')}
                              className="text-left group cursor-pointer"
                            >
                              <span className="block text-xs text-[var(--ink-muted)]">الكتاب الأصلي</span>
                              <span className="text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                                عرض النسخة الأصلية (PDF)
                              </span>
                            </button>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}

              <footer className="mt-14 pt-6 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-muted)] flex flex-wrap items-center justify-between gap-3">
                <span>الدعوة المباركة · الشيخ الشريف إبراهيم صالح الحسيني</span>
                <div className="flex flex-wrap items-center gap-4">
                  <PWAInstallButton
                    variant="link"
                    label="تحميل: Android · iPhone · Windows"
                    alwaysVisible
                  />
                  <button
                    type="button"
                    onClick={() => handleSelectNav('source')}
                    className="hover:text-[var(--ink)] underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    المصدر والنسخة الأصلية
                  </button>
                </div>
              </footer>
            </div>
          </main>
        </div>
      )}

      {/* Scroll-to-Top Quick Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className={`fixed right-4 z-30 w-10 h-10 rounded-full bg-[var(--accent)] text-white dark:text-[#08150e] shadow-lg inline-flex items-center justify-center hover:bg-[var(--accent-hover)] transition-all cursor-pointer ${
            hasBottomDock ? 'bottom-20 sm:bottom-24' : 'bottom-5'
          }`}
          aria-label="العودة للأعلى"
          title="العودة للأعلى"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {/* Offline Notification Banner */}
      {!isOnline && (
        <div
          className={`fixed left-4 z-50 flex items-center gap-2 rounded-lg bg-[var(--ink)] text-[var(--canvas)] px-3.5 py-2 text-xs font-medium shadow-lg ${
            hasBottomDock ? 'bottom-20 sm:bottom-24' : 'bottom-4'
          }`}
          role="status"
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span>وضع عدم الاتصال — القراءة والمقاطع المحفوظة متاحة</span>
        </div>
      )}

      {/* Distraction-free Recitation Focus Overlay (Day / Night) */}
      <RecitationFocusOverlay
        open={focusOpen}
        onClose={() => setFocusOpen(false)}
        currentTrack={player.currentTrack}
        currentIndex={player.currentIndex}
        queueLength={player.queueLength}
        isPlaying={player.isPlaying}
        isLoading={player.isLoading}
        currentTime={player.currentTime}
        duration={player.duration}
        playbackRate={player.playbackRate}
        repeatMode={player.repeatMode}
        repeatRemaining={player.repeatRemaining}
        theme={theme}
        onChangeTheme={setTheme}
        reciters={RECITERS}
        selectedReciterId={selectedReciterId}
        onSelectReciter={handleSelectReciter}
        ttsVoices={TTS_VOICES}
        selectedTtsVoice={selectedTtsVoice}
        onSelectTtsVoice={setSelectedTtsVoice}
        onTogglePlay={player.togglePlayPause}
        onNext={player.handleNext}
        onPrev={player.handlePrev}
        onSeek={player.seekTo}
        onCycleRepeat={player.cycleRepeatMode}
        onCycleRate={player.cyclePlaybackRate}
      />

      {/* Persistent Audio Player Dock */}
      <AudioDock
        currentTrack={player.currentTrack}
        currentIndex={player.currentIndex}
        queueLength={player.queueLength}
        isPlaying={player.isPlaying}
        isLoading={player.isLoading}
        error={player.error}
        currentTime={player.currentTime}
        duration={player.duration}
        playbackRate={player.playbackRate}
        repeatMode={player.repeatMode}
        repeatRemaining={player.repeatRemaining}
        theme={theme}
        onChangeTheme={setTheme}
        onOpenFocus={() => setFocusOpen(true)}
        reciters={RECITERS}
        selectedReciterId={selectedReciterId}
        onSelectReciter={handleSelectReciter}
        ttsVoices={TTS_VOICES}
        selectedTtsVoice={selectedTtsVoice}
        onSelectTtsVoice={setSelectedTtsVoice}
        onTogglePlay={player.togglePlayPause}
        onNext={player.handleNext}
        onPrev={player.handlePrev}
        onSeek={player.seekTo}
        onCycleRepeat={player.cycleRepeatMode}
        onCycleRate={player.cyclePlaybackRate}
        onClose={() => {
          setFocusOpen(false);
          player.stopAndClose();
        }}
        onClearError={player.clearError}
      />
    </div>
  );
}
