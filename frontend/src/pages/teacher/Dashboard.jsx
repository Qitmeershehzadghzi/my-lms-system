import { Users, BookOpen, ClipboardList, GraduationCap } from "lucide-react";
import { Card, StatCard } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PendingModule } from "@/components/common/PendingModule";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { getDashboard } from "@/services/dashboardApi";

/**
 * Teacher dashboard — consumes the backend /api/dashboard response.
 * All counts come from the API (assignedClasses, studentsInClasses).
 * Modules not yet on the backend are shown as pending implementation.
 */
export default function TeacherDashboard() {
  const { user } = useAuth();
  const { data, loading } = useFetch(() => getDashboard(), []);

  if (loading) return <Loader />;

  const counts = data?.counts ?? {};
  const modules = data?.modules ?? {};

  return (
    <div className="space-y-6">
      <Card className="gradient-primary text-primary-foreground">
        <div className="text-xs uppercase tracking-widest text-primary-foreground/80">
          Welcome back
        </div>
        <h1 className="font-display text-2xl font-semibold md:text-3xl">{user?.name}</h1>
        <div className="text-sm text-primary-foreground/90">
          {user?.subject ? `${user.subject} · ` : ""}
          {user?.employeeNo ? `Staff ${user.employeeNo}` : "Teacher account"}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Assigned classes"
          value={counts.assignedClasses ?? 0}
          hint="From backend"
          accent="primary"
          icon={<BookOpen className="h-5 w-5" />}
        />
        <StatCard
          label="Students"
          value={counts.studentsInClasses ?? 0}
          hint="In your classes"
          accent="teal"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="GR number"
          value={user?.grNumber ? "Issued" : "—"}
          hint="Staff identity"
          accent="warning"
          icon={<GraduationCap className="h-5 w-5" />}
        />
        <StatCard
          label="Account"
          value="Active"
          hint={user?.email}
          accent="success"
          icon={<ClipboardList className="h-5 w-5" />}
        />
      </div>

      <Card>
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-semibold">Teaching modules</h2>
          <Badge variant="muted" className="ml-auto">
            Live from API
          </Badge>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {["attendance", "homework"].map((key) => {
            const mod = modules[key];
            return (
              <div key={key}>
                <PendingModule
                  title={key.charAt(0).toUpperCase() + key.slice(1)}
                  description={
                    mod?.available === false
                      ? mod.message
                      : "This module will appear here once implemented on the backend."
                  }
                />
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
