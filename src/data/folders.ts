import type { Folder } from '../types/content';

export const FOLDERS: Folder[] = [
  {
    id: 'f1-opening',
    number: 1,
    title: 'الفاتحة والمعوذات وآيات الاستفتاح',
    shortTitle: 'الاستفتاح والمعوذات',
    subtitle: 'الفاتحة، الإخلاص، المعوذتان، البقرة، وآل عمران',
    pagesLabel: 'ص ٢–٣',
  },
  {
    id: 'f2-healing',
    number: 2,
    title: 'آيات الملك والشفاء والتنزيه',
    shortTitle: 'الملك والشفاء',
    subtitle: 'آل عمران، الأعراف، الإسراء، الكهف، المؤمنون، الصافات، الرحمن، والجن',
    pagesLabel: 'ص ٣–٥',
  },
  {
    id: 'f3-victory',
    number: 3,
    title: 'آيات إبطال السحر والنصر والتمكين',
    shortTitle: 'الإبطال والنصر',
    subtitle: 'الفرقان، الأعراف، يونس، الأنبياء، الفتح، القمر، المجادلة، الطلاق، والبقرة',
    pagesLabel: 'ص ٥–٦',
  },
  {
    id: 'f4-numbers',
    number: 4,
    title: 'دعوة الأعداد والحروف المقطعة',
    shortTitle: 'دعوة الأعداد',
    subtitle: 'من الواحد إلى العشرة مع آياتها المباركة والحروف المقطعة',
    pagesLabel: 'ص ٦–٨',
  },
  {
    id: 'f5-takwir',
    number: 5,
    title: 'آيات الإذعان والتكوير',
    shortTitle: 'آيات التكوير',
    subtitle: 'دعاء الوقاية، خطاب الطارق، وآيات التكوير للإبطال',
    pagesLabel: 'ص ٩–١٠',
  },
  {
    id: 'f6-protection',
    number: 6,
    title: 'آيات الحفظ والكفاية والتحصين',
    shortTitle: 'الحفظ والكفاية',
    subtitle: 'سبع عشرة آية ومقطعاً في الحفظ والكفاية والتحصين',
    pagesLabel: 'ص ١٠–١١',
  },
  {
    id: 'f7-closing',
    number: 7,
    title: 'الأدعية المباركة والخواتيم',
    shortTitle: 'الأدعية والخواتيم',
    subtitle: 'أدعية التحصين بالبسملة، خواتيم التوبة والحشر، المعوذتين، والصلاة التفريجية',
    pagesLabel: 'ص ١١–١٣',
  },
];

export const FOLDER_MAP: Record<string, Folder> = Object.fromEntries(
  FOLDERS.map((folder) => [folder.id, folder]),
);
