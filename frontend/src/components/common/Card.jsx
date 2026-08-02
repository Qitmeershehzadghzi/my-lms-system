import { cn } from "@/lib/utils";

/** Rounded surface card used across dashboards. */
export function Card({ children, className, as: Tag = "div" }) {
  return (
    <Tag
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/** Compact stat tile with icon and accent color. */
export function StatCard({ label, value, hint, accent = "primary", icon }) {
  const bg = {
    primary: "bg-primary/10 text-primary",
    teal: "bg-teal/15 text-teal-foreground",
    success: "bg-success/15 text-success",
    warning: "bg-warning/20 text-[color:var(--warning)]",
    danger: "bg-destructive/15 text-destructive",
  };
  return (
    <Card className="flex items-center justify-between">
      <div>
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
        <div className="mt-1 font-display text-3xl font-semibold">{value}</div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </div>
      <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl", bg[accent])}>
        {icon}
      </div>
    </Card>
  );
}
