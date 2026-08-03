import { cn } from "@/lib/utils";
export function StatCard({ label, value, icon: Icon, note, tone = "primary" }) {
  return (
    <div className="surface-card flex items-start gap-4 p-5">
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-xl",
          tone === "teal" ? "bg-teal-soft text-teal" : "bg-primary-soft text-primary",
        )}
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="font-display text-3xl font-semibold leading-tight">{value}</p>
        {note ? <p className="mt-0.5 text-xs text-muted-foreground">{note}</p> : null}
      </div>
    </div>
  );
}
