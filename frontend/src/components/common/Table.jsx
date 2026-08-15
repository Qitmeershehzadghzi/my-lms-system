import { Inbox } from "lucide-react";
import { EmptyState } from "@/components/common/Loader";
import { Card } from "@/components/common/Card";
import { cn } from "@/lib/utils";

/**
 * Table — reusable data table. Columns declare their own cell renderer so
 * pages stay small:
 *   columns = [{ key, header, cell?, className? }]
 * `cell` receives the row; falls back to the raw `row[key]` value.
 */
export function Table({
  columns,
  rows,
  rowKey,
  loading,
  emptyTitle = "Nothing here yet",
  emptyDescription,
  className,
}) {
  return (
    <Card className={cn("p-0 overflow-hidden", className)}>
      {loading ? (
        <div className="space-y-3 p-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              {columns.map((col) => (
                <span
                  key={col.key}
                  className={cn("skeleton-shimmer h-4 rounded-lg", i % 2 ? "w-1/3" : "w-1/4")}
                />
              ))}
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          icon={<Inbox className="h-6 w-6" />}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      "px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
                      col.className,
                    )}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  className="border-b border-border/70 transition-colors duration-150 last:border-0 hover:bg-primary-soft/40"
                >
                  {columns.map((col) => (
                    <td key={col.key} className={cn("px-4 py-3 align-middle", col.className)}>
                      {col.cell ? col.cell(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
