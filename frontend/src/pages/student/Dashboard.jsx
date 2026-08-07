import { CalendarCheck, ClipboardList, GraduationCap, BookOpen, Megaphone } from "lucide-react";
import { Card, StatCard } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PendingModule } from "@/components/common/PendingModule";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { getDashboard } from "@/services/dashboardApi";
import { formatDate } from "@/utils/formatters";

/**
 * Student dashboard — consumes the backend /api/dashboard response.
 * Counts/profile come from the API. Modules the backend has not implemented
 * yet are shown as "pending backend implementation" instead of fake data.
 */
export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading } = useFetch(() => getDashboard(), []);

  if (loading) return <Loader />;

  const profile = data?.profile ?? user;
  const modules = data?.modules ?? {};

  return (
    <div className="space-y-6">
      {/* Welcome banner — real profile from the backend */}
      <Card className="gradient-primary text-primary-foreground">
        <div className="flex flex-col gap-1">
          <div className="text-xs uppercase tracking-widest text-primary-foreground/80">
            Welcome back
          </div>
          <h1 className="font-display text-2xl font-semibold md:text-3xl">{profile?.name}</h1>
          <div className="text-sm text-primary-foreground/85">
            {profile?.grNumber ? (
              <span>
                GR {profile.grNumber}
                {profile?.classId ? " · Class assigned" : ""}
              </span>
            ) : (
              <span>Student portal</span>
            )}
          </div>
        </div>
      </Card>

      {/* Real account stats from the backend */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="GR number"
          value={profile?.grNumber ? profile.grNumber.split("-").pop() : "—"}
          hint="Student identity"
          accent="primary"
          icon={<GraduationCap className="h-5 w-5" />}
        />
        <StatCard
          label="Joined"
          value={profile?.joinedAt ? formatDate(profile.joinedAt) : "—"}
          hint="Admission date"
          accent="teal"
          icon={<CalendarCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Account"
          value="Active"
          hint={profile?.email}
          accent="success"
          icon={<ClipboardList className="h-5 w-5" />}
        />
        <StatCard
          label="Class"
          value={profile?.classId ? "Assigned" : "—"}
          hint="Class placement"
          accent="warning"
          icon={<BookOpen className="h-5 w-5" />}
        />
      </div>

      {/* Module availability — everything comes from the backend */}
      <Card>
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-semibold">Your modules</h2>
          <Badge variant="muted" className="ml-auto">
            Live from API
          </Badge>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {["attendance", "timetable", "homework", "results"].map((key) => {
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
