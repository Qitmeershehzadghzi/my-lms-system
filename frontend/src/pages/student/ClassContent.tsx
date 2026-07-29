import { useState } from "react";
import { FileText, BookOpen, ScrollText, Download } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { forClass } from "@/services/contentApi";
import { getClass } from "@/services/classApi";
import { teachers } from "@/utils/mockData";
import { formatDate, formatSize } from "@/utils/formatters";

const TYPE_META = {
  notes: { icon: FileText, label: "Notes", variant: "default" as const },
  book: { icon: BookOpen, label: "Book", variant: "gold" as const },
  paper: { icon: ScrollText, label: "Past Paper", variant: "success" as const },
};

/** Student view: browse notes/books/past-papers for their enrolled class. */
export default function ClassContent() {
  const { user } = useAuth();
  const { data: klass } = useFetch(() => getClass(user!.classId!), [user?.classId]);
  const { data: files, loading } = useFetch(() => forClass(user!.classId!), [user?.classId]);
  const [tab, setTab] = useState<"all" | "notes" | "book" | "paper">("all");

  const filtered = (files ?? []).filter((f) => tab === "all" || f.type === tab);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Class Content</h1>
        <p className="text-sm text-muted-foreground">{klass?.name} · {klass?.schedule}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all","notes","book","paper"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full border px-4 py-1.5 text-sm capitalize transition-colors ${
              tab === t ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted"
            }`}
          >
            {t === "all" ? "All" : t === "paper" ? "Past Papers" : t + "s"}
          </button>
        ))}
      </div>

      {loading ? (
        <Loader />
      ) : filtered.length === 0 ? (
        <EmptyState title="No files yet" description="Materials will appear here once your teacher uploads them." icon={<FileText className="h-8 w-8" />} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((f) => {
            const meta = TYPE_META[f.type];
            const Icon = meta.icon;
            const teacher = teachers.find((t) => t.id === f.uploadedBy);
            return (
              <Card key={f.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>
                <div>
                  <div className="font-medium text-foreground">{f.title}</div>
                  <div className="text-xs text-muted-foreground">{f.description}</div>
                </div>
                <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground">
                  <div>
                    <div>{teacher?.name}</div>
                    <div>{formatDate(f.uploadedAt)} · {formatSize(f.sizeKb)}</div>
                  </div>
                  <button
                    onClick={() => toast.success(`Downloading ${f.title}`)}
                    className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    <Download className="h-3.5 w-3.5" /> {f.fileType.toUpperCase()}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
