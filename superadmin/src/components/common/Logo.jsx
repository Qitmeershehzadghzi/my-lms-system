/**
 * Logo — Digitalize School System (Super Admin Portal)
 * Uses the actual branded logo image with emerald glow accent.
 * compact=true → icon only, compact=false → icon + wordmark
 */
export function Logo({ className = "size-10", compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/logo.png"
        alt="Digitalize School System"
        className={`${className} shrink-0 rounded-xl object-contain`}
        style={{
          filter: "drop-shadow(0 2px 10px rgba(52,211,153,0.5))",
        }}
      />

      {!compact && (
        <span className="leading-tight">
          <span
            className="block font-display text-sm font-bold tracking-tight"
            style={{
              background: "linear-gradient(120deg, #10b981, #06b6d4)",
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
