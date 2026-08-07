import { CalendarCheck, GraduationCap, Users } from "lucide-react";
import { Card, StatCard } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PendingModule } from "@/components/common/PendingModule";
import { PageHeader } from "@/components/common/PageHeader";
import { ChildSwitcher } from "@/components/parent/ChildSwitcher";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { useParentChild } from "@/hooks/useParentChild";
import { getDashboard } from "@/services/dashboardApi";

/**
 * Parent dashboard — consumes the backend /api/dashboard response.
 * The child list comes from the API (and the ChildSwitcher uses the real
 * /parents/:id/children endpoint). Modules not yet on the backend are shown
 * as pending implementation.
 */
export default function ParentDashboard() {
  const { user } = useAuth();
  const { children, child, setChildId, loading: childrenLoading } = useParentChild();
  const { data, loading } = useFetch(() => getDashboard(), []);

  if (childrenLoading || loading) return <Loader />;

  const counts = data?.counts ?? {};
  const modules = data?.modules ?? {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name?.split(" ")[0]}`}
        subtitle={child ? `Viewing ${child.name}'s progress` : "Select a child to get started"}
      />

      <ChildSwitcher children={children} childId={child?.id} setChildId={setChildId} />

      {child && (
        <>
          <Card className="gradient-primary text-primary-foreground">
            <div className="text-xs uppercase tracking-widest text-primary-foreground/80">
              Student overview
            </div>
            <h1 className="font-display text-2xl font-semibold md:text-3xl">{child.name}</h1>
            <div className="text-sm text-primary-foreground/85">
              {child.grNumber ? `GR ${child.grNumber}` : "GR not assigned"}
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard
              label="Linked children"
              value={counts.children ?? children.length}
              hint="On your account"
              accent="primary"
              icon={<Users className="h-5 w-5" />}
            />
            <StatCard
              label="Selected child"
              value={child.name.split(" ")[0]}
              hint={child.grNumber || "GR pending"}
              accent="teal"
              icon={<GraduationCap className="h-5 w-5" />}
            />
            <StatCard
              label="Attendance"
              value="—"
              hint="Pending module"
              accent="warning"
              icon={<CalendarCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Account"
              value="Active"
              hint={user?.email}
              accent="success"
              icon={<Users className="h-5 w-5" />}
            />
          </div>

          <Card>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-semibold">Child modules</h2>
              <Badge variant="muted" className="ml-auto">
                Live from API
              </Badge>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {["attendance", "homework", "results"].map((key) => {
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
        </>
      )}
    </div>
  );
}
