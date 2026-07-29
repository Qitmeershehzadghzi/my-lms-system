/** Logo — inline SVG mark: dome + globe + pen, in institute green/gold. */
export function Logo({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Jamia-tul-Madinah logo">
      <circle cx="32" cy="32" r="30" fill="var(--primary-dark)" />
      <circle cx="32" cy="32" r="26" fill="none" stroke="var(--gold)" strokeWidth="1.5" />
      <path
        d="M32 14c6 4.5 9 9 9 13.5H23c0-4.5 3-9 9-13.5Z"
        fill="var(--gold)"
      />
      <rect x="23" y="28.5" width="18" height="14" rx="1.5" fill="var(--primary-foreground)" opacity="0.92" />
      <path d="M27 42.5v-7a5 5 0 0 1 10 0v7" fill="var(--primary-dark)" />
      <circle cx="32" cy="11.5" r="1.8" fill="var(--gold)" />
      <path d="M14 46h36" stroke="var(--gold)" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 52.5l9-6 2.2 2.6-9 6Z" fill="var(--gold)" />
    </svg>
  );
}
