import { GraduationCap } from "lucide-react";
import { Card } from "@/components/common/Card";

/**
 * ChildSwitcher — lets a parent pick which child to view across the parent
 * portal. Hidden when the parent has only one child.
 */
export function ChildSwitcher({ children, childId, setChildId }) {
  const kids = children ?? [];

  if (kids.length === 0) {
    return (
      <Card>
        <p className="text-sm text-muted-foreground">
          No children are linked to your account yet. Please contact the school office.
        </p>
      </Card>
    );
  }

  if (kids.length <= 1) return null;

  return (
    <Card className="flex items-center gap-3 py-3">
      <GraduationCap className="h-5 w-5 shrink-0 text-primary" />
      <label className="flex-1 text-sm">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Viewing child
        </span>
        <select
          value={childId ?? ""}
          onChange={(e) => setChildId(e.target.value)}
          className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm"
        >
          {kids.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name} · {k.rollNo}
            </option>
          ))}
        </select>
      </label>
    </Card>
  );
}
