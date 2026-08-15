/** Loader — centered branded spinner used while data resolves. */
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
export function Loader({ label = "Loading…" }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground animate-fade-in">
      <span className="relative flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary animate-pulse-ring">
        <Loader2 className="size-6 animate-spin" />
      </span>
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

/** Skeleton — shimmering placeholder block used while data loads. */
export function Skeleton({ className }) {
  return <div className={cn("skeleton-shimmer rounded-lg", className)} aria-hidden="true" />;
}

/** SkeletonTable — placeholder toolbar + rows for tables while loading. */
export function SkeletonTable({ rows = 6, cols = 4 }) {
  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center gap-3 border-b border-border bg-muted/30 px-4 py-3.5">
        <Skeleton className="h-9 w-56" />
        <div className="ml-auto flex items-center gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-28" />
        </div>
      </div>
      <div className="space-y-4 p-5">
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
