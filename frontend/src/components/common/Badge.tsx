import { cn } from "@/lib/utils";

/** Colored status pill for attendance and content categories. */
export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "gold" | "muted";
  className?: string;
}) {
  const styles: Record<string, string> = {
    default: "bg-primary/10 text-primary",
    success: "bg-success/15 text-success",
    warning: "bg-warning/20 text-[color:var(--warning)]",
    danger: "bg-destructive/15 text-destructive",
    gold: "bg-gold/20 text-gold-foreground",
    muted: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
