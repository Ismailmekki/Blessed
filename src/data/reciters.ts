import type { Reciter, TtsVoice } from '../types/content';

// قراء جمهورية السودان فقط — مصاحف كاملة (١١٤ سورة) موثّقة من شبكة mp3quran
export const RECITERS: Reciter[] = [
  {
    id: 'sd-noreen',
    name: 'الشيخ نورين محمد صديق',
    riwayah: 'الدوري عن أبي عمرو',
    style: 'مرتل · ١١٤ سورة كاملة',
    surahServerUrl: 'https://cdn.mp3quran.net/audio/noreen-siddiq/r1/',
  },
  {
    id: 'sd-zain',
    name: 'الشيخ الزين محمد أحمد',
    riwayah: 'حفص عن عاصم',
    style: 'مرتل · ١١٤ سورة كاملة',
    surahServerUrl: 'https://cdn.mp3quran.net/audio/zain-ahmad/r1/',
  },
  {
    id: 'sd-fateh',
    name: 'الشيخ الفاتح محمد الزبير',
    riwayah: 'الدوري عن أبي عمرو',
    style: 'مرتل · ١١٤ سورة كاملة',
    surahServerUrl: 'https://cdn.mp3quran.net/audio/fateh-zubair/r1/',
  },
  {
    id: 'sd-abdulkareem-hafs',
    name: 'الشيخ محمد عبدالكريم (حفص)',
    riwayah: 'حفص عن عاصم',
    style: 'مرتل · ١١٤ سورة كاملة',
    surahServerUrl: 'https://cdn.mp3quran.net/audio/muhammad-abdulkareem/r1/',
  },
  {
    id: 'sd-abdulkareem-warsh',
    name: 'الشيخ محمد عبدالكريم (ورش)',
    riwayah: 'ورش عن نافع من طريق الأصبهاني',
    style: 'مرتل · ١١٤ سورة كاملة',
    surahServerUrl: 'https://cdn.mp3quran.net/audio/muhammad-abdulkareem/r2/',
  },
];

export const TTS_VOICES: TtsVoice[] = [
  { id: 'Charon', name: 'صوت هادئ وقور', style: 'قراءة متأنية' },
  { id: 'Fenrir', name: 'صوت جهوري خاشع', style: 'نبرة واضحة' },
  { id: 'Kore', name: 'صوت ناعم متوازن', style: 'قراءة سلسة' },
];
