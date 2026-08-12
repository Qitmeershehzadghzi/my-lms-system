/**
 * ActivityFeed — dashboard list of recent scans, uploads, and enrollments.
 * Kept in components/common because multiple pages could reuse the feed layout.
 */
import { Banknote, BookUp, GraduationCap, QrCode, Settings2 } from "lucide-react";
import { formatDateTime } from "@/utils/formatters";
const ICONS = {
  scan: QrCode,
  upload: BookUp,
  enrollment: GraduationCap,
  fee: Banknote,
  system: Settings2,
};
export function ActivityFeed({ items }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => {
        const Icon = ICONS[item.kind];
        return (
          <li key={item.id} className="flex items-start gap-3 py-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm">{item.message}</p>
              <p className="text-xs text-muted-foreground">{formatDateTime(item.at)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
