import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Monitor,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

type InstallTab = 'android' | 'ios' | 'windows';

interface PWAInstallButtonProps {
  compact?: boolean;
  label?: string;
  variant?: 'button' | 'link';
  alwaysVisible?: boolean;
}

export function PWAInstallButton({
  compact = false,
  label = 'تحميل التطبيق',
  variant = 'button',
  alwaysVisible = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<InstallTab>('android');
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled && !alwaysVisible) {
    return null;
  }

  const openModal = () => {
    const initial: InstallTab =
      platform === 'ios' ? 'ios' : platform === 'windows' ? 'windows' : 'android';
    setActiveTab(initial);
    setShowModal(true);
  };

  const handleDirectInstall = async () => {
    await install();
  };

  const handleDownloadWindowsShortcut = () => {
    const appUrl = window.location.origin;
    const content = `[InternetShortcut]\r\nURL=${appUrl}\r\nIconFile=${appUrl}/favicon.ico\r\nIconIndex=0\r\n`;
    const blob = new Blob([content], { type: 'application/x-ms-shortcut;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'الدعوة-المباركة.url';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  };

  const tabs: Array<{ id: InstallTab; label: string; icon: typeof Smartphone }> = [
    { id: 'android', label: 'Android', icon: Smartphone },
    { id: 'ios', label: 'iPhone', icon: Share },
    { id: 'windows', label: 'Windows', icon: Monitor },
  ];

  return (
    <>
      {variant === 'link' ? (
        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={openModal}
          className={`inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:border-[var(--accent)]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'px-3 py-1.5 text-xs font-medium' : 'px-3.5 py-2 text-xs font-medium'
          }`}
          title="تحميل التطبيق لأجهزة Android و iPhone و Windows"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>{label}</span>
        </button>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="تحميل تطبيق الدعوة المباركة لجميع الأجهزة"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-2xl overflow-hidden text-right"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 pt-6 pb-4 bg-[var(--surface)] border-b border-[var(--border)] flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-quran text-2xl font-bold text-[var(--accent)] leading-tight">
                  تحميل تطبيق «الدعوة المباركة»
                </h3>
                <p className="text-xs text-[var(--ink-secondary)]">
                  يعمل على Android و iPhone و Windows ويدعم القراءة دون إنترنت
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--canvas)] cursor-pointer shrink-0"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Platform Tabs */}
            <div className="px-6 pt-4">
              <div
                className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)]"
                role="tablist"
                aria-label="اختر نوع الجهاز"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`h-10 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--accent)] text-white dark:text-[#08150e] shadow-xs'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span dir="ltr">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Content */}
            <div className="px-6 py-5 space-y-4">
              {activeTab === 'android' && (
                <div className="space-y-4">
                  {isInstallable && (
                    <button
                      type="button"
                      onClick={handleDirectInstall}
                      className="w-full py-3 px-4 rounded-xl bg-[var(--accent)] text-white dark:text-[#08150e] text-sm font-semibold hover:bg-[var(--accent-hover)] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>تثبيت مباشر الآن على Android</span>
                    </button>
                  )}

                  <ol className="space-y-2.5 text-sm text-[var(--ink-secondary)] leading-relaxed list-decimal list-inside">
                    <li>
                      افتح التطبيق في متصفح <strong className="text-[var(--ink)]">Chrome</strong> أو{' '}
                      <strong className="text-[var(--ink)]">Edge</strong> على هاتف Android.
                    </li>
                    <li>
                      اضغط على أيقونة القائمة <strong className="text-[var(--ink)]">(⋮)</strong> أعلى المتصفح.
                    </li>
                    <li>
                      اختر <strong className="text-[var(--ink)]">«تثبيت التطبيق»</strong> أو{' '}
                      <strong className="text-[var(--ink)]">«الإضافة إلى الشاشة الرئيسية»</strong> ثم أكّد التثبيت.
                    </li>
                  </ol>
                  <p className="text-xs text-[var(--ink-muted)] bg-[var(--surface)] border border-[var(--border-subtle)] rounded-lg px-3.5 py-2.5">
                    سيظهر التطبيق بأيقونته الخضراء على شاشة الهاتف ويدعم اختصارات القرآن والإذاعة والأدعية مباشرة.
                  </p>
                </div>
              )}

              {activeTab === 'ios' && (
                <div className="space-y-4">
                  <ol className="space-y-2.5 text-sm text-[var(--ink-secondary)] leading-relaxed list-decimal list-inside">
                    <li>
                      افتح الرابط في متصفح <strong className="text-[var(--ink)]">Safari</strong> على جهاز{' '}
                      <strong className="text-[var(--ink)]">iPhone</strong> أو{' '}
                      <strong className="text-[var(--ink)]">iPad</strong>.
                    </li>
                    <li>
                      اضغط على زر <strong className="text-[var(--ink)]">المشاركة (Share)</strong> أسفل الشاشة.
                    </li>
                    <li>
                      مرّر للأسفل واختر{' '}
                      <strong className="text-[var(--ink)]">«إضافة إلى الشاشة الرئيسية»</strong>.
                    </li>
                    <li>
                      اضغط <strong className="text-[var(--ink)]">«إضافة» (Add)</strong> أعلى الشاشة.
                    </li>
                  </ol>
                  <p className="text-xs text-[var(--ink-muted)] bg-[var(--surface)] border border-[var(--border-subtle)] rounded-lg px-3.5 py-2.5">
                    ملاحظة: في أجهزة iPhone يتم التثبيت من متصفح Safari ليفتح التطبيق بملء الشاشة ويدعم التصفح دون إنترنت.
                  </p>
                </div>
              )}

              {activeTab === 'windows' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    {isInstallable && (
                      <button
                        type="button"
                        onClick={handleDirectInstall}
                        className="flex-1 py-3 px-4 rounded-xl bg-[var(--accent)] text-white dark:text-[#08150e] text-sm font-semibold hover:bg-[var(--accent-hover)] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>تثبيت كتطبيق Windows</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleDownloadWindowsShortcut}
                      className={`py-3 px-4 rounded-xl text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer ${
                        isInstallable
                          ? 'border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] hover:bg-[var(--surface)]'
                          : 'flex-1 bg-[var(--accent)] text-white dark:text-[#08150e] hover:bg-[var(--accent-hover)]'
                      }`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>تنزيل اختصار سطح المكتب (.url)</span>
                    </button>
                  </div>

                  <ol className="space-y-2.5 text-sm text-[var(--ink-secondary)] leading-relaxed list-decimal list-inside">
                    <li>
                      في متصفح <strong className="text-[var(--ink)]">Edge</strong> أو{' '}
                      <strong className="text-[var(--ink)]">Chrome</strong> على Windows، اضغط على أيقونة التثبيت داخل شريط العنوان.
                    </li>
                    <li>
                      اضغط <strong className="text-[var(--ink)]">«تثبيت»</strong> ليعمل البرنامج في نافذة مستقلة مع أيقونة في قائمة ابدأ وشريط المهام.
                    </li>
                    <li>
                      كما يمكنك تنزيل اختصار سطح المكتب أعلاه وفتحه مباشرة بنقرتين (يعمل أيضاً على أجهزة Mac بنفس الطريقة عبر Chrome أو Safari).
                    </li>
                  </ol>
                </div>
              )}

              {/* Share / Copy URL for opening on another device */}
              <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--canvas)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)]/40 transition-colors cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>تم نسخ رابط التطبيق</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ الرابط لإرساله لجهاز آخر</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="h-9 px-4 rounded-lg bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
