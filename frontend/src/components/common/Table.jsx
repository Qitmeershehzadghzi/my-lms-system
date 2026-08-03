import { Inbox } from "lucide-react";
import { Loader, EmptyState } from "@/components/common/Loader";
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
        <Loader />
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
              <tr className="border-b border-border bg-muted/60 text-left">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn("px-4 py-3 font-medium text-muted-foreground", col.className)}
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
                  className="border-b border-border/70 transition-colors last:border-0 hover:bg-muted/60"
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
