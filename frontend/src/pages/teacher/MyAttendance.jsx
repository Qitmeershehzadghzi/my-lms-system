import { CalendarCheck } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { staffApi } from "@/services/staffApi";

export default function TeacherMyAttendance() {
  const { data, loading } = useFetch(() => staffApi.getLeaves(), []);

  if (loading) return <Loader />;

  const leaves = Array.isArray(data?.data) ? data.data : [];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-primary" />
          <h1 className="font-display text-xl font-semibold">Teacher Attendance & Leaves</h1>
        </div>
      </Card>

      <div className="space-y-4">
        <h2 className="font-semibold text-lg">My Submitted Leave Applications</h2>
        {leaves.length === 0 ? (
          <Card className="text-center py-6 text-muted-foreground">No leave applications submitted.</Card>
        ) : (
          leaves.map((l) => (
            <Card key={l.id || l._id} className="p-4 flex justify-between items-center">
              <div>
                <p className="font-semibold text-sm">{l.leaveType}</p>
                <p className="text-xs text-muted-foreground">{new Date(l.startDate).toLocaleDateString()} - {new Date(l.endDate).toLocaleDateString()}</p>
                <p className="text-xs text-muted-foreground mt-1">Reason: {l.reason}</p>
              </div>
              <Badge variant={l.status === "approved" ? "success" : l.status === "rejected" ? "destructive" : "warning"}>
                {l.status?.toUpperCase()}
              </Badge>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
