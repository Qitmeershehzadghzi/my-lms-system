/** ScanFeed — live "just marked" list, newest entry on top. */
import { CheckCircle2, Clock, RefreshCcw } from "lucide-react";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatTime } from "@/utils/formatters";

export interface FeedEntry {
  key: string;
  name: string;
  className: string;
  at: string;
  status: string;
  duplicate: boolean;
}

export function ScanFeed({ entries }: { entries: FeedEntry[] }) {
  if (!entries.length) {
    return (
      <EmptyState
        icon={RefreshCcw}
        title="No scans yet in this session"
        description="Scanned students and teachers will appear here instantly."
      />
    );
  }

  return (
    <ul className="divide-y divide-border">
      {entries.map((e) => (
        <li key={e.key} className="flex items-center gap-3 py-3">
          <span
            className={
              e.duplicate
                ? "flex size-9 items-center justify-center rounded-lg bg-gold-soft text-accent-foreground"
                : "flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary"
            }
          >
            {e.duplicate ? <Clock className="size-4" /> : <CheckCircle2 className="size-4" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{e.name}</p>
            <p className="text-xs text-muted-foreground">
              {e.className} · {formatTime(e.at)}
            </p>
          </div>
          <StatusBadge status={e.duplicate ? "pending" : e.status} />
        </li>
      ))}
    </ul>
  );
}
