/** StatusBadge — colour-coded pill for attendance/person/approval statuses. */
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
const TONE = {
  present: "bg-primary-soft text-primary border-transparent",
  approved: "bg-primary-soft text-primary border-transparent",
  active: "bg-primary-soft text-primary border-transparent",
  paid: "bg-primary-soft text-primary border-transparent",
  late: "bg-teal-soft text-teal border-transparent",
  pending: "bg-teal-soft text-teal border-transparent",
  partial: "bg-teal-soft text-teal border-transparent",
  absent: "bg-destructive/10 text-destructive border-transparent",
  rejected: "bg-destructive/10 text-destructive border-transparent",
  inactive: "bg-muted text-muted-foreground border-transparent",
  due: "bg-destructive/10 text-destructive border-transparent",
};
export function StatusBadge({ status }) {
  return (
    <Badge
      className={cn(
        "capitalize",
        TONE[status] ?? "bg-muted text-muted-foreground border-transparent",
      )}
    >
      {status}
    </Badge>
  );
}
