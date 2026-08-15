/**
 * Logo — Digitalize School System
 * Uses the actual logo image integrated from the branding assets.
 * compact=true → icon only (square crop), compact=false → icon + wordmark
 */
export function Logo({ className = "size-10", compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {/* Logo image */}
      <img
        src="/logo.png"
        alt="Digitalize School System"
        className={`${className} shrink-0 rounded-xl object-contain`}
        style={{
          filter: "drop-shadow(0 2px 8px rgba(99,102,241,0.45))",
        }}
      />

      {/* Wordmark — hidden when compact */}
      {!compact && (
        <span className="leading-tight">
          <span
            className="block font-display text-sm font-bold tracking-tight"
            style={{
              background: "linear-gradient(120deg, #6366f1, #06b6d4)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Digitalize
          </span>
          <span className="block text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">
            School System
          </span>
        </span>
      )}
    </span>
  );
}
