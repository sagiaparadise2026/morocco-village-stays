export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="var(--card)" />
      <circle cx="33" cy="15" r="8" fill="var(--sun)" />
      <path d="M2 41 18 14l10 16 6-8 12 19Z" fill="var(--primary)" />
      <path d="M19 41V30h3v-2h2v2h5v-2h2v2h3v11Z" fill="var(--card)" />
      <rect x="25" y="34" width="4" height="7" fill="var(--sun)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark className="h-9 w-9 shrink-0 rounded-xl border border-border" />
      <span className="flex flex-col leading-none">
        <span className="text-lg font-extrabold tracking-tight text-primary">
          Bladi <span className="text-sun">Tour</span>
        </span>
        <span className="text-[11px] font-medium text-muted-foreground" lang="ar" dir="rtl">
          بلادي تور
        </span>
      </span>
    </span>
  );
}
