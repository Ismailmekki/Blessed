import { Download, FileText } from 'lucide-react';
import { IslamicRosette, ManuscriptDivider } from './IslamicOrnament';

const PDF_PATH = '/assets/aistudio/12_92fe9853.pdf';

export function SourceView() {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="text-center space-y-4">
        <div className="flex justify-center text-[var(--bronze)]">
          <IslamicRosette className="w-11 h-11" />
        </div>
        <h2 className="font-quran text-4xl sm:text-5xl font-bold text-[var(--ink)] tracking-tight">
          الدعوة المباركة
        </h2>
        <p className="max-w-2xl mx-auto text-base sm:text-lg leading-relaxed text-[var(--ink-secondary)]">
          الخاصة بعلاج جميع الأمراض الظاهرة والباطنة وإبطال جميع الأسحار، وحلّ العقد والربط، ووقف الحال، والتحصين من جميع أنواع الشرور. وهي دعوة تضمنت ثلاثة أشياء: الإسم الأعظم، وسرّه، وكلمته.
        </p>
      </div>

      <ManuscriptDivider />

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm border-b border-[var(--border)] pb-8">
        <div className="rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] p-5">
          <dt className="text-[var(--accent)] font-medium mb-1">المؤلف</dt>
          <dd className="text-base font-medium text-[var(--ink)]">
            خادم السنّة والأثر الشيخ الشريف إبراهيم صالح الحسيني (رضي الله عنه)
          </dd>
        </div>
        <div className="rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] p-5">
          <dt className="text-[var(--accent)] font-medium mb-1">الجمع والترتيب</dt>
          <dd className="text-base font-medium text-[var(--ink)]">
            خادم الحضرة الإبراهيمية الدكتور وهبي آدم سليمان
          </dd>
        </div>
        <div className="rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] p-5">
          <dt className="text-[var(--accent)] font-medium mb-1">القرآن الكريم والتلاوات والتفسير</dt>
          <dd className="text-base text-[var(--ink-secondary)] leading-relaxed">
            المصحف كاملاً (١١٤ سورة) بالرسم العثماني مع التفسير الميسر، وتلاوات قرّاء جمهورية السودان فقط (نورين محمد صديق، الزين محمد أحمد، الفاتح محمد الزبير، محمد عبدالكريم بروايتي حفص وورش).
          </dd>
        </div>
        <div className="rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] p-5">
          <dt className="text-[var(--accent)] font-medium mb-1">الأدعية والإذاعات المباشرة</dt>
          <dd className="text-base text-[var(--ink-secondary)] leading-relaxed">
            قراءة صوتية متأنية لنصوص الأدعية المباركة مع حفظ مؤقت، بالإضافة إلى ١٧٨ إذاعة قرآنية مباشرة على مدار ٢٤ ساعة تتصدرها إذاعات السودان.
          </dd>
        </div>
      </dl>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[var(--ink)] font-semibold">
            <FileText className="w-4 h-4 text-[var(--accent)]" />
            <span>النسخة الأصلية للكتاب (١٣ صفحة)</span>
          </div>
          <a
            href={PDF_PATH}
            download="الدعوة-المباركة.pdf"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface)] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تحميل الملف</span>
          </a>
        </div>

        <div className="w-full h-[680px] rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
          <iframe
            src={PDF_PATH}
            title="النسخة الأصلية من كتاب الدعوة المباركة"
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </section>
  );
}
