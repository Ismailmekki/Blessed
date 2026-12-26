export type EntryType = 'ayah' | 'dua' | 'mixed';
export type ThemeMode = 'light' | 'sepia' | 'dark';
export type QuranFont = 'uthmani' | 'amiri' | 'naskh';
export type RepeatMode = 'off' | '3' | '7' | 'infinite';
export type NavSection = 'quran' | 'folders' | 'duas' | 'radio' | 'bookmarks' | 'source';

export interface SurahMeta {
  number: number;
  name: string;
  fullName: string;
  numberOfAyahs: number;
  revelationType: string;
}

export interface SurahAyah {
  numberInSurah: number;
  text: string;
}

export interface RadioStation {
  id: number;
  name: string;
  url: string;
  category: 'sudan' | 'general' | 'reciters';
}

export interface Folder {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  pagesLabel: string;
}

export interface AyahClip {
  surah: number;
  ayah: number;
  surahName: string;
  text: string;
}

export interface AyahSegment {
  kind: 'ayah';
  id: string;
  surah: number;
  surahName: string;
  from: number;
  to: number;
  basmalah?: boolean;
  ayahs: AyahClip[];
  afterText?: string;
}

export interface DuaSegment {
  kind: 'dua';
  id: string;
  heading?: string;
  text: string;
}

export type ContentSegment = AyahSegment | DuaSegment;

export interface EntryItem {
  id: string;
  folderId: string;
  type: EntryType;
  title: string;
  sourceRef: string;
  pageLabel: string;
  segments: ContentSegment[];
}

export interface Reciter {
  id: string;
  name: string;
  riwayah: string;
  style: string;
  surahServerUrl: string;
}

export interface TtsVoice {
  id: 'Charon' | 'Fenrir' | 'Kore' | 'Puck' | 'Zephyr';
  name: string;
  style: string;
}

export interface PlaybackTrack {
  id: string;
  entryId: string;
  folderId: string;
  segmentId: string;
  kind: 'ayah' | 'dua' | 'radio';
  title: string;
  subtitle: string;
  isLive?: boolean;
  streamUrl?: string;
  // For Surah clip
  surah?: number;
  surahName?: string;
  fromAyah?: number;
  toAyah?: number;
  displayText?: string;
  // For Dua TTS
  text?: string;
}
