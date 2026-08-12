import { CalendarCheck } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { attendanceApi } from "@/services/attendanceApi";

export default function ParentChildAttendance() {
  const { user } = useAuth();
  const firstChildId = user?.childrenIds?.[0] || user?.children?.[0]?.id;

  const { data, loading } = useFetch(
    () => (firstChildId ? attendanceApi.getChildAttendance(firstChildId) : Promise.resolve({ data: [] })),
    [firstChildId]
  );

  if (loading) return <Loader />;

  const records = Array.isArray(data?.data) ? data.data : [];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-primary" />
          <h1 className="font-display text-xl font-semibold">Child Attendance Log</h1>
        </div>
      </Card>

      {!firstChildId ? (
        <Card className="text-center py-8 text-muted-foreground">No child linked to parent account.</Card>
      ) : records.length === 0 ? (
        <Card className="text-center py-8 text-muted-foreground">No attendance records found for child.</Card>
      ) : (
        <div className="space-y-3">
          {records.map((r) => (
            <Card key={r.id || r._id} className="flex items-center justify-between p-4">
              <div>
                <p className="font-semibold text-sm">{new Date(r.date).toLocaleDateString()}</p>
                <p className="text-xs text-muted-foreground">Check-in: {r.checkInTime || "N/A"}</p>
              </div>
              <Badge variant={r.status === "present" ? "success" : "destructive"}>
                {r.status?.toUpperCase()}
              </Badge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
