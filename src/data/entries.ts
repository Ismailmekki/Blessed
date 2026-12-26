import type { EntryItem, PlaybackTrack, RadioStation, SurahMeta } from '../types/content';
import { ENTRIES_PART_1 } from './entriesPart1';
import { ENTRIES_PART_2 } from './entriesPart2';
import { stripTashkeel, toArabicDigits } from '../utils/arabic';

export const ALL_ENTRIES: EntryItem[] = [...ENTRIES_PART_1, ...ENTRIES_PART_2];

export function buildTracksForEntry(entry: EntryItem): PlaybackTrack[] {
  const tracks: PlaybackTrack[] = [];
  for (const segment of entry.segments) {
    if (segment.kind === 'ayah') {
      const joinedText = segment.ayahs
        .map((a) => `${a.text} ﴿${toArabicDigits(a.ayah)}﴾`)
        .join(' ');
      const rangeLabel =
        segment.from === segment.to
          ? `الآية ${toArabicDigits(segment.from)}`
          : `الآيات ${toArabicDigits(segment.from)}–${toArabicDigits(segment.to)}`;
      tracks.push({
        id: `${entry.id}:${segment.id}:surah-${segment.surah}`,
        entryId: entry.id,
        folderId: entry.folderId,
        segmentId: segment.id,
        kind: 'ayah',
        title: `سورة ${segment.surahName}`,
        subtitle: `تلاوة السورة كاملة · ${rangeLabel}`,
        surah: segment.surah,
        surahName: segment.surahName,
        fromAyah: segment.from,
        toAyah: segment.to,
        displayText: joinedText,
      });
    } else {
      tracks.push({
        id: `${entry.id}:${segment.id}:dua`,
        entryId: entry.id,
        folderId: entry.folderId,
        segmentId: segment.id,
        kind: 'dua',
        title: entry.title,
        subtitle: `دعاء · ${entry.pageLabel}`,
        text: segment.text,
        displayText: segment.text,
      });
    }
  }
  return tracks;
}

export function buildTracksForEntries(entries: EntryItem[]): PlaybackTrack[] {
  return entries.flatMap((entry) => buildTracksForEntry(entry));
}

export function buildTrackForSurah(surah: SurahMeta, displayText?: string): PlaybackTrack {
  return {
    id: `quran-surah-${surah.number}`,
    entryId: `quran-surah-${surah.number}`,
    folderId: 'quran',
    segmentId: `seg-surah-${surah.number}`,
    kind: 'ayah',
    title: `سورة ${surah.name}`,
    subtitle: `${surah.revelationType} · ${toArabicDigits(surah.numberOfAyahs)} آية`,
    surah: surah.number,
    surahName: surah.name,
    fromAyah: 1,
    toAyah: surah.numberOfAyahs,
    displayText,
  };
}

export function buildTrackForRadio(station: RadioStation): PlaybackTrack {
  const categoryLabel =
    station.category === 'sudan'
      ? 'إذاعة من السودان · بث مباشر ٢٤ ساعة'
      : station.category === 'general'
        ? 'بث مباشر ٢٤ ساعة'
        : 'إذاعة قارئ · بث مباشر ٢٤ ساعة';
  return {
    id: `radio-${station.id}`,
    entryId: `radio-${station.id}`,
    folderId: 'radio',
    segmentId: `seg-radio-${station.id}`,
    kind: 'radio',
    isLive: true,
    streamUrl: station.url,
    title: `إذاعة ${station.name}`,
    subtitle: categoryLabel,
    displayText: `البث المباشر على مدار ٢٤ ساعة — إذاعة ${station.name}`,
  };
}

export function entryMatchesQuery(entry: EntryItem, query: string): boolean {
  const normalized = stripTashkeel(query);
  if (!normalized) {
    return true;
  }
  if (stripTashkeel(entry.title).includes(normalized)) {
    return true;
  }
  if (stripTashkeel(entry.sourceRef).includes(normalized)) {
    return true;
  }
  for (const segment of entry.segments) {
    if (segment.kind === 'dua') {
      if (stripTashkeel(segment.text).includes(normalized)) {
        return true;
      }
    } else {
      if (stripTashkeel(segment.surahName).includes(normalized)) {
        return true;
      }
      if (segment.afterText && stripTashkeel(segment.afterText).includes(normalized)) {
        return true;
      }
      for (const ayah of segment.ayahs) {
        if (stripTashkeel(ayah.text).includes(normalized)) {
          return true;
        }
      }
    }
  }
  return false;
}
