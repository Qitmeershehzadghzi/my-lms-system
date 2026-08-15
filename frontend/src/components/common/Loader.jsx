import { cn } from "@/lib/utils";
import { Inbox } from "lucide-react";

/** Full-page loader — branded spinner with a soft pulse ring. */
export function Loader({ className }) {
  return (
    <div
      className={cn(
        "flex items-center justify-center py-16 animate-fade-in",
        className,
      )}
    >
      <span className="relative flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary animate-pulse-ring">
        <span className="size-6 rounded-full border-[3px] border-primary/25 border-t-primary animate-spin" />
      </span>
    </div>
  );
}

/**
 * Skeleton — shimmering placeholder block used while data loads.
 * Width/height come from className (e.g. "h-4 w-24").
 */
export function Skeleton({ className }) {
  return <div className={cn("skeleton-shimmer rounded-lg", className)} aria-hidden="true" />;
}

/** SkeletonCard — placeholder surface for cards / list items while loading. */
export function SkeletonCard({ lines = 3, className }) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-5 shadow-card", className)}>
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      {lines > 0 && (
        <div className="mt-4 space-y-2">
          {Array.from({ length: lines }).map((_, i) => (
            <Skeleton key={i} className="h-3 w-full" />
          ))}
        </div>
      )}
    </div>
  );
}

/** SkeletonTable — placeholder rows for data tables while loading. */
export function SkeletonTable({ rows = 6, cols = 4, className }) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card shadow-card", className)}>
      <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-5 py-3.5">
        <Skeleton className="h-4 w-40" />
        <div className="ml-auto flex items-center gap-2">
          <Skeleton className="h-9 w-56 rounded-lg" />
        </div>
      </div>
      <div className="space-y-3 p-5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            {Array.from({ length: cols }).map((_, j) => (
              <Skeleton key={j} className={cn("h-4", j === 0 ? "w-1/4" : "flex-1")} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Inline placeholder for empty lists / no data. */
export function EmptyState({ title, description, icon, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-muted/30 py-12 px-6 text-center animate-fade-in">
      <span className="relative flex size-14 items-center justify-center">
        <span className="absolute inset-0 rounded-2xl bg-primary/10 blur-xl" />
        <span className="relative flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-soft to-violet-soft text-primary ring-1 ring-primary/15">
          {icon ?? <Inbox className="size-5" />}
        </span>
      </span>
      <div>
        <p className="font-display text-lg font-semibold">{title}</p>
        {description && (
          <p className="mx-auto mt-0.5 max-w-sm text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
