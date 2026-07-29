import { cn } from "@/lib/utils";

/** Rounded surface card used across dashboards. */
export function Card({
  children,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: React.ElementType;
}) {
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

export function StatCard({
  label,
  value,
  hint,
  accent = "primary",
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: "primary" | "gold" | "success" | "warning" | "danger";
  icon?: React.ReactNode;
}) {
  const bg: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    gold: "bg-gold/20 text-gold-foreground",
    success: "bg-success/15 text-success",
    warning: "bg-warning/20 text-[color:var(--warning)]",
    danger: "bg-destructive/15 text-destructive",
  };
  return (
    <Card className="flex items-center justify-between">
      <div>
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="mt-1 font-display text-3xl font-semibold">{value}</div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </div>
      <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl", bg[accent])}>
        {icon}
      </div>
    </Card>
  );
}
