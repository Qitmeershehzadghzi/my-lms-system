import { cn } from "@/lib/utils";

/** Colored status pill for attendance, homework, fees and content categories. */
export function Badge({ children, variant = "default", className, dot }) {
  const styles = {
    default: "bg-primary-soft text-primary",
    primary: "bg-primary-soft text-primary",
    secondary: "bg-secondary text-secondary-foreground",
    success: "bg-success/15 text-success",
    warning: "bg-amber-soft text-amber",
    danger: "bg-rose-soft text-rose",
    destructive: "bg-rose-soft text-rose",
    teal: "bg-teal-soft text-teal-foreground",
    muted: "bg-muted text-muted-foreground",
    outline: "border border-border bg-transparent text-foreground",
  };
  const dots = {
    default: "bg-primary",
    primary: "bg-primary",
    secondary: "bg-secondary-foreground",
    success: "bg-success",
    warning: "bg-amber",
    danger: "bg-rose",
    destructive: "bg-rose",
    teal: "bg-teal",
    muted: "bg-muted-foreground",
    outline: "bg-foreground",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium",
        styles[variant] ?? styles.default,
        className,
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full", dots[variant] ?? dots.default)} />}
      {children}
    </span>
  );
}
