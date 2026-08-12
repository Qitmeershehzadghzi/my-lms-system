/** Logo — generic school mark: open book + graduation cap in brand blue/teal. */
export function Logo({ className = "size-10" }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="School logo">
      <circle cx="32" cy="32" r="30" fill="var(--primary)" />
      <circle cx="32" cy="32" r="26" fill="none" stroke="var(--teal)" strokeWidth="1.5" />
      {/* Open book */}
      <path
        d="M17 26c5-2.5 9.5-1.5 15 3 5.5-4.5 10-5.5 15-3v17c-5-2.5-9.5-1.5-15 3-5.5-4.5-10-5.5-15-3V26Z"
        fill="var(--primary-foreground)"
      />
      <path d="M32 29v17" stroke="var(--primary)" strokeWidth="1.6" />
      {/* Graduation cap */}
      <path d="M32 15l15 6-15 6-15-6 15-6Z" fill="var(--teal)" />
      <path
        d="M21 22.5V29c0 2 5 4 11 4s11-2 11-4v-6.5"
        fill="none"
        stroke="var(--teal)"
        strokeWidth="1.8"
      />
      <circle cx="47" cy="22.5" r="1.6" fill="var(--teal)" />
    </svg>
  );
}
