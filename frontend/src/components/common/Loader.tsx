import { cn } from "@/lib/utils";

/** Full-page loader. */
export function Loader({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center py-16", className)}>
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

/** Inline placeholder for empty lists / no data. */
export function EmptyState({
  title,
  description,
  icon,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 py-12 text-center">
      <div className="text-muted-foreground">{icon}</div>
      <div className="font-medium text-foreground">{title}</div>
      {description && <div className="text-sm text-muted-foreground">{description}</div>}
    </div>
  );
}
