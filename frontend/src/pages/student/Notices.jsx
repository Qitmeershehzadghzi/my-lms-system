import { Megaphone, CalendarDays } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { noticeApi } from "@/services/noticeApi";
import { cn } from "@/lib/utils";

export default function StudentNotices() {
  const { data, loading } = useFetch(() => noticeApi.getNotices(), []);

  if (loading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
    );

  const notices = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <PageHeader title="Notices" subtitle="School announcements and updates for students." />

      {notices.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            title="No notices right now"
            description="When the school shares announcements, they'll appear here first."
            icon={<Megaphone className="size-6" />}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {notices.map((n) => {
            const high = n.priority === "high";
            return (
              <Card
                key={n.id || n._id}
                className={cn(
                  "relative overflow-hidden p-5 transition-all duration-200 hover:shadow-lift",
                  high && "border-l-4 border-l-rose",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {high ? (
                    <Badge variant="destructive" dot>
                      High priority
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Notice</Badge>
                  )}
                  <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="size-3.5" />
                    {n.date
                      ? new Date(n.date).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : ""}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold">{n.title}</h2>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {n.content}
                </p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
