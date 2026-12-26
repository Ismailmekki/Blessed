const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

export function pad3(num: number): string {
  return String(num).padStart(3, '0');
}

export function buildSurahUrl(serverUrl: string, surah: number): string {
  const base = serverUrl.endsWith('/') ? serverUrl : `${serverUrl}/`;
  return `${base}${pad3(surah)}.mp3`;
}

export function stripTashkeel(input: string): string {
  return input
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function countEntryAyahs(segments: Array<{ kind: string; ayahs?: unknown[] }>): number {
  let total = 0;
  for (const seg of segments) {
    if (seg.kind === 'ayah' && Array.isArray(seg.ayahs)) {
      total += seg.ayahs.length;
    }
  }
  return total;
}
