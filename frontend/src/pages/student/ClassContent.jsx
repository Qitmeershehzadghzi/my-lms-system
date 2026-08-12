import { BookOpen, FileText } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { contentApi } from "@/services/contentApi";

export default function StudentClassContent() {
  const { data, loading } = useFetch(() => contentApi.getContent({ targetRole: "students" }), []);

  if (loading) return <Loader />;

  const items = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" />
          <h1 className="font-display text-xl font-semibold">Class Content & Digital Library</h1>
        </div>
      </Card>

      {items.length === 0 ? (
        <Card className="text-center py-8 text-muted-foreground">No learning materials uploaded yet.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id || item._id} className="p-4 space-y-2">
              <div className="flex justify-between items-center">
                <Badge variant="teal">{item.subject || "General"}</Badge>
                <a href={item.fileUrl} target="_blank" rel="noreferrer" className="text-xs text-primary underline">Download</a>
              </div>
              <p className="font-semibold text-lg flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" /> {item.title}
              </p>
              {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
