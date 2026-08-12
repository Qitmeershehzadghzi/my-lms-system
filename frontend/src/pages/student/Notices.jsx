import { Megaphone } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { noticeApi } from "@/services/noticeApi";

export default function StudentNotices() {
  const { data, loading } = useFetch(() => noticeApi.getNotices(), []);

  if (loading) return <Loader />;

  const notices = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-primary" />
          <h1 className="font-display text-xl font-semibold">Student Notices & Announcements</h1>
        </div>
      </Card>

      {notices.length === 0 ? (
        <Card className="text-center py-8 text-muted-foreground">No notices active right now.</Card>
      ) : (
        <div className="space-y-4">
          {notices.map((n) => (
            <Card key={n.id || n._id} className="p-4 space-y-2">
              <div className="flex justify-between items-center">
                <Badge variant={n.priority === "high" ? "destructive" : "secondary"}>
                  {n.priority?.toUpperCase()} PRIORITY
                </Badge>
                <span className="text-xs text-muted-foreground">{new Date(n.date).toLocaleDateString()}</span>
              </div>
              <p className="font-semibold text-lg">{n.title}</p>
              <p className="text-sm text-muted-foreground whitespace-pre-line">{n.content}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
