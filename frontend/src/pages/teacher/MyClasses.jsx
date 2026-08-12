import { School } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";

export default function TeacherMyClasses() {
  const { data, loading } = useFetch(() => classApi.getClasses(), []);

  if (loading) return <Loader />;

  const classes = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-2">
          <School className="h-5 w-5 text-primary" />
          <h1 className="font-display text-xl font-semibold">My Assigned Classes</h1>
        </div>
      </Card>

      {classes.length === 0 ? (
        <Card className="text-center py-8 text-muted-foreground">No classes assigned yet.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {classes.map((cls) => (
            <Card key={cls.id || cls._id} className="p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-lg">{cls.name}</span>
                <Badge variant="primary">Grade {cls.grade} - {cls.section}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">Room: {cls.room || "N/A"} | Capacity: {cls.capacity}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
