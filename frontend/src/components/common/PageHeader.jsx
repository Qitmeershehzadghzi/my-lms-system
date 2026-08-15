/**
 * PageHeader — consistent page title block used at the top of every page.
 * Optional `actions` slot for buttons like "New", "Download" etc.
 */
export function PageHeader({ title, subtitle, actions, kicker }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center animate-fade-up">
      <div className="min-w-0">
        {kicker ? (
          <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
            {kicker}
          </p>
        ) : null}
        <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
