import { useMemo, useState } from "react";
import { BookOpen, Download, Search, Library } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { FileTypeIcon, fileTypeOf } from "@/components/common/FileTypeIcon";
import { useFetch } from "@/hooks/useFetch";
import { contentApi } from "@/services/contentApi";
import { cn } from "@/lib/utils";

const DAY_MS = 24 * 60 * 60 * 1000;

/** True when the material was added in the last 7 days. */
const isNew = (item) => {
  const ts = item?.createdAt
    ? new Date(item.createdAt).getTime()
    : item?.uploadedAt
      ? new Date(item.uploadedAt).getTime()
      : null;
  if (!ts || Number.isNaN(ts)) return false;
  return Date.now() - ts < 7 * DAY_MS;
};

const formatAdded = (item) => {
  const ts = item?.createdAt ?? item?.uploadedAt;
  if (!ts) return "Recently added";
  try {
    return new Date(ts).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "Recently added";
  }
};

export default function StudentClassContent() {
  const { data, loading } = useFetch(() => contentApi.getContent({ targetRole: "students" }), []);
  const [activeSubject, setActiveSubject] = useState("all");
  const [query, setQuery] = useState("");

  const items = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  const subjects = useMemo(() => {
    const set = new Set(items.map((i) => (i.subject || "General").trim()).filter(Boolean));
    return ["all", ...Array.from(set)];
  }, [items]);

  const visible = useMemo(() => {
    let list = items;
    if (activeSubject !== "all")
      list = list.filter((i) => (i.subject || "General").trim() === activeSubject);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (i) =>
          (i.title || "").toLowerCase().includes(q) ||
          (i.description || "").toLowerCase().includes(q) ||
          (i.subject || "").toLowerCase().includes(q),
      );
    }
    return list;
  }, [items, activeSubject, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class Content"
        subtitle="Study materials, notes and books for your class — light on data, easy to browse."
      />

      {/* Subject tabs + search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {subjects.map((s) => {
            const count =
              s === "all"
                ? items.length
                : items.filter((i) => (i.subject || "General").trim() === s).length;
            const active = activeSubject === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setActiveSubject(s)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all duration-200",
                  active
                    ? "border-primary/30 bg-primary-soft text-primary shadow-sm"
                    : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground",
                )}
              >
                {s === "all" ? "All subjects" : s}
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[11px] font-semibold",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search materials…"
            className="field h-10 pl-9"
          />
        </div>
      </div>

      {/* Materials */}
      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            title={items.length === 0 ? "No materials uploaded yet" : "Nothing matches your search"}
            description={
              items.length === 0
                ? "Your teacher hasn't shared study material for this subject yet. Check back soon — new notes and books will appear here."
                : "Try a different subject tab or search term."
            }
            icon={<Library className="size-6" />}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => {
            const { label: typeLabel } = fileTypeOf(item.fileUrl, item.title);
            return (
              <Card
                key={item.id || item._id}
                className="group flex items-center gap-4 p-4 transition-all duration-200 hover:border-primary/25 hover:shadow-lift"
              >
                <FileTypeIcon
                  url={item.fileUrl}
                  title={item.title}
                  className="size-12"
                  size="size-6"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-foreground">{item.title}</p>
                    {isNew(item) && (
                      <Badge variant="success" dot className="animate-fade-in">
                        New
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                    {item.description || "Study material shared by your class teacher."}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Badge variant="teal">{item.subject || "General"}</Badge>
                    </span>
                    <span className="capitalize">{typeLabel}</span>
                    <span className="flex items-center gap-1">
                      <BookOpen className="size-3" /> Added {formatAdded(item)}
                    </span>
                  </div>
                </div>

                <a
                  href={item.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition-all duration-200 hover:bg-primary/90 hover:shadow-md active:scale-[0.97]"
                >
                  <Download className="size-4" />
                  <span className="hidden sm:inline">Open</span>
                </a>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
