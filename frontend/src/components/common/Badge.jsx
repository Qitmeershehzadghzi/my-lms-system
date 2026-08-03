import { cn } from "@/lib/utils";

/** Colored status pill for attendance, homework, fees and content categories. */
export function Badge({ children, variant = "default", className }) {
  const styles = {
    default: "bg-primary/10 text-primary",
    success: "bg-success/15 text-success",
    warning: "bg-warning/20 text-[color:var(--warning)]",
    danger: "bg-destructive/15 text-destructive",
    teal: "bg-teal/15 text-teal-foreground",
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
