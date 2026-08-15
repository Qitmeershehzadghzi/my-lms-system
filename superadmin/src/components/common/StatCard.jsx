import { cn } from "@/lib/utils";

const TONES = {
  primary: "bg-gradient-to-br from-primary to-violet text-white shadow-primary/30",
  teal: "bg-gradient-to-br from-teal to-sky text-white shadow-teal/30",
  violet: "bg-gradient-to-br from-violet to-primary text-white shadow-violet/30",
  amber: "bg-gradient-to-br from-amber to-rose text-white shadow-amber/30",
  sky: "bg-gradient-to-br from-sky to-primary text-white shadow-sky/30",
  success: "bg-gradient-to-br from-success to-teal text-white shadow-success/30",
  danger: "bg-gradient-to-br from-destructive to-rose text-white shadow-destructive/30",
};

export function StatCard({ label, value, icon: Icon, note, tone = "primary", delay = 0 }) {
  return (
    <div
      className="surface-card group animate-fade-up flex items-start gap-4 p-5 hover:border-primary/25 hover:shadow-lift"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-xl shadow-lg transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-105",
          TONES[tone] ?? TONES.primary,
        )}
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p className="font-display text-3xl font-semibold leading-tight tabular-nums">{value}</p>
        {note ? <p className="mt-0.5 text-xs text-muted-foreground">{note}</p> : null}
      </div>
    </div>
  );
}
