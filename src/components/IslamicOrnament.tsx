export function IslamicRosette({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="16"
        y="16"
        width="32"
        height="32"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <rect
        x="16"
        y="16"
        width="32"
        height="32"
        transform="rotate(45 32 32)"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <circle cx="32" cy="32" r="9" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <circle cx="32" cy="32" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function ManuscriptDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-4 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-[var(--border)]" />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-4 h-4 text-[var(--bronze)] shrink-0"
      >
        <path
          d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      </svg>
      <div className="h-px flex-1 bg-[var(--border)]" />
    </div>
  );
}
