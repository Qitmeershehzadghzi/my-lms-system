export function PageHeader({ title, subtitle, actions, kicker }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
      <div className="min-w-0">
        {kicker ? (
          <p className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
            {kicker}
          </p>
        ) : null}
        <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
        {subtitle ? <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 [&>*]:animate-fade-up">{actions}</div>
      ) : null}
    </div>
  );
}
