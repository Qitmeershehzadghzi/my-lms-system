/** StatusBadge — colour-coded pill for attendance/person/approval statuses. */
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TONE: Record<string, string> = {
  present: "bg-primary-soft text-primary border-transparent",
  approved: "bg-primary-soft text-primary border-transparent",
  active: "bg-primary-soft text-primary border-transparent",
  late: "bg-gold-soft text-accent-foreground border-transparent",
  pending: "bg-gold-soft text-accent-foreground border-transparent",
  absent: "bg-destructive/10 text-destructive border-transparent",
  rejected: "bg-destructive/10 text-destructive border-transparent",
  inactive: "bg-muted text-muted-foreground border-transparent",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge className={cn("capitalize", TONE[status] ?? "bg-muted text-muted-foreground border-transparent")}>
      {status}
    </Badge>
  );
}
