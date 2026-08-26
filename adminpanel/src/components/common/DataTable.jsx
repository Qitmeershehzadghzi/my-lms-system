/**
 * DataTable — reusable searchable, sortable, paginated table in components/common.
 * Bulletproof implementation supporting both `rows` and `data` props, optional rowKey,
 * and flexible column definitions.
 */
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Inbox, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SkeletonTable } from "@/components/common/Loader";
import { EmptyState } from "@/components/common/EmptyState";
import { cn } from "@/lib/utils";

export function DataTable({
  columns = [],
  rows,
  data,
  loading = false,
  searchable = true,
  searchPlaceholder = "Search…",
  pageSize = 10,
  emptyTitle = "Nothing here yet",
  emptyDescription,
  onRowClick,
  toolbar,
  rowKey,
}) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(0);

  const safeColumns = Array.isArray(columns) ? columns : [];
  const tableRows = Array.isArray(rows) ? rows : Array.isArray(data) ? data : [];

  const raw = (row, col) => {
    if (!col || !row) return "";
    if (col.value) return col.value(row);
    const key = col.key || col.accessor;
    return key ? (row[key] ?? "") : "";
  };

  const filtered = useMemo(() => {
    let list = tableRows;
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((row) =>
        safeColumns.some((c) => String(raw(row, c)).toLowerCase().includes(q)),
      );
    }
    if (sortKey) {
      const col = safeColumns.find((c) => (c.key || c.accessor) === sortKey);
      if (col) {
        list = [...list].sort((a, b) => {
          const av = raw(a, col);
          const bv = raw(b, col);
          const cmp =
            typeof av === "number" && typeof bv === "number"
              ? av - bv
              : String(av).localeCompare(String(bv));
          return sortDir === "asc" ? cmp : -cmp;
        });
      }
    }
    return list;
  }, [tableRows, query, sortKey, sortDir, safeColumns]);

  const pageCount = Math.max(1, Math.ceil((filtered?.length || 0) / pageSize));
  const current = Math.min(page, pageCount - 1);
  const visible = (filtered || []).slice(current * pageSize, current * pageSize + pageSize);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const getRowKey = (row, idx) => {
    if (typeof rowKey === "function") return rowKey(row);
    if (typeof rowKey === "string" && row[rowKey]) return row[rowKey];
    return row?.id || row?._id || row?.key || idx;
  };

  return (
    <div className="surface-card animate-fade-up overflow-hidden border border-border rounded-xl">
      {(searchable || toolbar) && (
        <div className="flex flex-wrap items-center gap-3 border-b border-border bg-muted/30 px-4 py-3.5">
          {searchable && (
            <div className="relative min-w-56 flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={searchPlaceholder}
                className="bg-card pl-9 text-xs"
              />
            </div>
          )}
          {toolbar}
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={6} cols={safeColumns.length || 4} />
      ) : visible.length === 0 ? (
        <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left">
                {safeColumns.map((col, idx) => {
                  const key = col.key || col.accessor || `col-${idx}`;
                  return (
                    <th
                      key={key}
                      className={cn(
                        "px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
                        col.className,
                      )}
                    >
                      {col.sortable ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(key)}
                          className="inline-flex items-center gap-1.5 rounded-md hover:text-foreground transition-colors"
                        >
                          {col.header || col.label || col.name}
                          {sortKey === key &&
                            (sortDir === "asc" ? (
                              <ArrowUp className="size-3 text-primary" />
                            ) : (
                              <ArrowDown className="size-3 text-primary" />
                            ))}
                        </button>
                      ) : (
                        col.header || col.label || col.name
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visible.map((row, rowIdx) => (
                <tr
                  key={getRowKey(row, rowIdx)}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    "border-b border-border/70 last:border-0 transition-colors duration-150",
                    onRowClick && "cursor-pointer hover:bg-primary-soft/40",
                  )}
                >
                  {safeColumns.map((col, colIdx) => {
                    const key = col.key || col.accessor || `cell-${colIdx}`;
                    return (
                      <td key={key} className={cn("px-4 py-3 align-middle text-xs", col.className)}>
                        {col.cell ? col.cell(row) : col.render ? col.render(row) : String(raw(row, col))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && (filtered?.length || 0) > pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
          <span>
            Showing {current * pageSize + 1}–{Math.min(filtered.length, (current + 1) * pageSize)}{" "}
            of {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
              className="size-8 p-0"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="tabular-nums">
              Page {current + 1} / {pageCount}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={current >= pageCount - 1}
              onClick={() => setPage(current + 1)}
              className="size-8 p-0"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
