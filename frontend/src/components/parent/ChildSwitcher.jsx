import { GraduationCap, Users } from "lucide-react";
import { Card } from "@/components/common/Card";
import { cn } from "@/lib/utils";

/**
 * ChildSwitcher — lets a parent pick which child to view across the parent
 * portal. Hidden when the parent has only one child.
 */
export function ChildSwitcher({ children, childId, setChildId }) {
  const kids = children ?? [];

  if (kids.length === 0) {
    return (
      <Card className="flex items-center gap-3 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Users className="size-5" />
        </span>
        <p className="text-sm text-muted-foreground">
          No children are linked to your account yet. Please contact the school office.
        </p>
      </Card>
    );
  }

  if (kids.length <= 1) return null;

  return (
    <Card className="p-3">
      <div className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <GraduationCap className="size-3.5 text-primary" />
        Viewing child
      </div>
      <div className="flex flex-wrap gap-2">
        {kids.map((k) => {
          const active = String(k.id) === String(childId);
          return (
            <button
              key={k.id}
              type="button"
              onClick={() => setChildId(k.id)}
              className={cn(
                "group flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all duration-200",
                active
                  ? "border-primary/30 bg-primary-soft shadow-sm"
                  : "border-border bg-card hover:border-primary/30 hover:bg-muted/40",
              )}
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all duration-200",
                  active
                    ? "gradient-brand text-white shadow-sm"
                    : "bg-muted text-muted-foreground group-hover:bg-primary-soft group-hover:text-primary",
                )}
              >
                {k.name?.charAt(0) || "?"}
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    "block truncate text-sm font-semibold",
                    active ? "text-primary" : "text-foreground",
                  )}
                >
                  {k.name}
                </span>
                {k.rollNo && (
                  <span className="block truncate text-xs text-muted-foreground">
                    Roll {k.rollNo}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
