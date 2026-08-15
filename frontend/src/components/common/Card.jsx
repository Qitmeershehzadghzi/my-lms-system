import { cn } from "@/lib/utils";

/** Rounded surface card used across dashboards. */
export function Card({ children, className, as: Tag = "div" }) {
  return (
    <Tag
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-card transition-all duration-200 hover:shadow-lift hover:border-primary/20",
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
    primary: "bg-gradient-to-br from-primary to-violet text-white shadow-primary/25",
    teal: "bg-gradient-to-br from-teal to-sky text-white shadow-teal/25",
    success: "bg-gradient-to-br from-success to-teal text-white shadow-success/25",
    warning: "bg-gradient-to-br from-amber to-rose text-white shadow-amber/25",
    danger: "bg-gradient-to-br from-destructive to-rose text-white shadow-destructive/25",
  };
  return (
    <Card className="group flex items-center justify-between">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
        <div className="mt-1 font-display text-3xl font-semibold tabular-nums">{value}</div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </div>
      <div
        className={cn(
          "flex h-12 w-12 items-center justify-center rounded-xl shadow-lg transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-105",
          bg[accent] ?? bg.primary,
        )}
      >
        {icon}
      </div>
    </Card>
  );
}
