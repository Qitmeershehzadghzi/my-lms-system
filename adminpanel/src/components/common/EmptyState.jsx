export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center animate-fade-in">
      <span className="relative flex size-16 items-center justify-center">
        <span className="absolute inset-0 rounded-2xl bg-primary/10 blur-xl" />
        <span className="relative flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-soft to-violet-soft text-primary ring-1 ring-primary/15">
          <Icon className="size-7" />
        </span>
      </span>
      <div>
        <p className="font-display text-xl font-semibold">{title}</p>
        {description ? (
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
