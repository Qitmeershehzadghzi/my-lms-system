import { useState } from "react";
import { Megaphone, Pin } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { forClass } from "@/services/noticeApi";
import { NOTICE_CATEGORIES } from "@/utils/constants";
import { formatDate } from "@/utils/formatters";

const CATEGORY_VARIANT = { general: "default", exam: "warning", fee: "teal", event: "success" };

/** Student notices — school-wide and class announcements feed. */
export default function Notices() {
  const { user } = useAuth();
  const { data: notices, loading } = useFetch(() => forClass(user.classId), [user?.classId]);
  const [filter, setFilter] = useState("all");

  const filtered = (notices ?? []).filter((n) => filter === "all" || n.category === filter);

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader title="Notices" subtitle="Announcements for your class and the whole school." />

      <div className="flex flex-wrap gap-2">
        {["all", ...Object.keys(NOTICE_CATEGORIES)].map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`rounded-full border px-4 py-1.5 text-sm capitalize transition-colors ${
              filter === c
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card hover:bg-muted"
            }`}
          >
            {c === "all" ? "All" : NOTICE_CATEGORIES[c].label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No notices"
          description="New announcements will appear here."
          icon={<Megaphone className="h-8 w-8" />}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((n) => (
            <Card key={n.id} className="relative">
              {n.pinned && (
                <span className="absolute right-4 top-4 text-primary">
                  <Pin className="h-4 w-4" />
                </span>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={CATEGORY_VARIANT[n.category] ?? "default"}>
                  {NOTICE_CATEGORIES[n.category]?.label ?? n.category}
                </Badge>
                {n.audience === "class" ? (
                  <Badge variant="muted">Class only</Badge>
                ) : (
                  <Badge variant="teal">School-wide</Badge>
                )}
                {n.pinned && <Badge variant="warning">Pinned</Badge>}
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold">{n.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
              <div className="mt-3 text-xs text-muted-foreground">
                {n.postedBy} · {formatDate(n.postedAt)}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
