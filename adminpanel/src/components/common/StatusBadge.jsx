/** StatusBadge — colour-coded pill with status dot for attendance/person/approval statuses. */
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
const TONE = {
  present: "bg-primary-soft text-primary border-transparent",
  approved: "bg-primary-soft text-primary border-transparent",
  active: "bg-primary-soft text-primary border-transparent",
  paid: "bg-primary-soft text-primary border-transparent",
  late: "bg-teal-soft text-teal border-transparent",
  pending: "bg-amber-soft text-amber border-transparent",
  partial: "bg-teal-soft text-teal border-transparent",
  absent: "bg-rose-soft text-rose border-transparent",
  rejected: "bg-rose-soft text-rose border-transparent",
  inactive: "bg-muted text-muted-foreground border-transparent",
  due: "bg-rose-soft text-rose border-transparent",
};
const DOT = {
  present: "bg-primary",
  approved: "bg-primary",
  active: "bg-primary",
  paid: "bg-primary",
  late: "bg-teal",
  pending: "bg-amber",
  partial: "bg-teal",
  absent: "bg-rose",
  rejected: "bg-rose",
  inactive: "bg-muted-foreground",
  due: "bg-rose",
};
export function StatusBadge({ status }) {
  const tone = TONE[status] ?? "bg-muted text-muted-foreground border-transparent";
  return (
    <Badge className={cn("capitalize", tone)}>
      <span className={cn("size-1.5 rounded-full", DOT[status] ?? "bg-muted-foreground")} />
      {status}
    </Badge>
  );
}
