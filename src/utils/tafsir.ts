// Shared fetcher & in-memory cache for authentic Al-Tafsir Al-Muyassar (التفسير الميسر)
// Endpoint: https://api.alquran.cloud/v1/surah/{number}/ar.muyassar
// Also cached offline via Workbox runtimeCaching ('quran-tafsir-cache').

const tafsirCache = new Map<number, Record<number, string>>();
const inflightRequests = new Map<number, Promise<Record<number, string>>>();

export function getCachedSurahTafsir(surahNumber: number): Record<number, string> | undefined {
  return tafsirCache.get(surahNumber);
}

export async function fetchSurahTafsir(surahNumber: number): Promise<Record<number, string>> {
  const existing = tafsirCache.get(surahNumber);
  if (existing) {
    return existing;
  }

  const inflight = inflightRequests.get(surahNumber);
  if (inflight) {
    return inflight;
  }

  const promise = (async () => {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/ar.muyassar`);
    if (!res.ok) {
      throw new Error('تعذر تحميل التفسير الميسر');
    }
    const json = (await res.json()) as {
      data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
    };
    const ayahs = json.data?.ayahs;
    if (!Array.isArray(ayahs) || ayahs.length === 0) {
      throw new Error('بيانات التفسير غير مكتملة');
    }
    const map: Record<number, string> = {};
    for (const item of ayahs) {
      map[item.numberInSurah] = item.text.trim();
    }
    tafsirCache.set(surahNumber, map);
    return map;
  })();

  inflightRequests.set(surahNumber, promise);
  try {
    return await promise;
  } finally {
    inflightRequests.delete(surahNumber);
  }
}
