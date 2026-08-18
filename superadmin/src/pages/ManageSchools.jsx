/** ManageSchools — SUPERADMIN school + campus management via the backend.
 *  Schools list comes from GET /schools; campuses from
 *  GET /schools/:id/campuses; campus creation via POST. */
import { useState } from "react";
import { Building2, Check, Clock3, Plus, School, SlidersHorizontal, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Loader } from "@/components/common/Loader";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { schoolApi } from "@/services/schoolApi";
import { formatDate } from "@/utils/formatters";
import { useAuth } from "@/hooks/useAuth";

export function ManageSchools() {
  const { activeSchool, selectSchool, clearActiveSchool } = useAuth();
  const { data: schools, loading, refetch } = useFetch(() => schoolApi.getSchools(), []);
  const { data: requests, refetch: refetchRequests } = useFetch(
    () => schoolApi.getSchoolRequests("pending"),
    [],
  );
  const [campuses, setCampuses] = useState({});
  const [expanded, setExpanded] = useState(null);
  const [creating, setCreating] = useState(null); // school object
  const [campusName, setCampusName] = useState("");
  const [campusLocation, setCampusLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [decisionBusyId, setDecisionBusyId] = useState(null);

  /** Approving a request creates the School + first campus and links the admin. */
  const decideRequest = async (request, decision) => {
    setDecisionBusyId(request.id);
    const res =
      decision === "approve"
        ? await schoolApi.approveSchoolRequest(request.id)
        : await schoolApi.rejectSchoolRequest(request.id);
    setDecisionBusyId(null);
    if (!res.success) {
      toast.error(res.message || `Could not ${decision} the request`);
      return;
    }
    toast.success(decision === "approve" ? "School request approved" : "School request rejected", {
      description:
        decision === "approve" && res.data?.school
          ? `${res.data.school.name} (${res.data.school.code}) created`
          : request.schoolName,
    });
    void refetchRequests();
    void refetch();
  };

  const toggleExpand = async (school) => {
    if (expanded === school.id) {
      setExpanded(null);
      return;
    }
    setExpanded(school.id);
    if (!campuses[school.id]) {
      const res = await schoolApi.getCampuses(school.id);
      if (res.success) setCampuses((prev) => ({ ...prev, [school.id]: res.data }));
    }
  };

  const createCampus = async () => {
    if (!creating || !campusName.trim()) return;
    setBusy(true);
    const res = await schoolApi.createCampus(creating.id, {
      name: campusName.trim(),
      location: campusLocation.trim(),
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not create campus");
      return;
    }
    toast.success("Campus created", { description: `${creating.name} · ${campusName}` });
    setCreating(null);
    setCampusName("");
    setCampusLocation("");
    if (campuses[creating.id]) {
      const refreshed = await schoolApi.getCampuses(creating.id);
      if (refreshed.success) setCampuses((prev) => ({ ...prev, [creating.id]: refreshed.data }));
    }
    void refetch();
  };

  if (loading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Manage Schools"
        subtitle="Click 'Manage Workspace' on any school to enter its full dashboard, students, teachers, classes & fees."
      />

      {activeSchool && (
        <div className="mb-6 p-4 surface-card border-l-4 border-l-primary flex items-center justify-between">
          <div className="flex items-center gap-3">
            <School className="size-6 text-primary" />
            <div>
              <p className="font-semibold text-sm">
                Currently Managing:{" "}
                <span className="text-primary font-bold">{activeSchool.name}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                All sidebar options (Students, Teachers, Classes, Fees, Exams) are now scoped to
                this school.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => clearActiveSchool()}>
            Exit School Scope
          </Button>
        </div>
      )}

      {(requests ?? []).length > 0 && (
        <section className="surface-card mb-6 overflow-hidden">
          <div className="flex items-center gap-3 border-b border-border px-5 py-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-warning/15 text-warning">
              <Clock3 className="size-5" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold">
                School creation requests ({(requests ?? []).length})
              </p>
              <p className="text-xs text-muted-foreground">
                Approving a request creates the school and links its admin automatically.
              </p>
            </div>
          </div>
          <ul className="divide-y divide-border">
            {(requests ?? []).map((r) => (
              <li
                key={r.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.schoolName}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.requestedByName} · {r.requestedByEmail} · {r.city || "—"} ·{" "}
                    {r.createdAt ? formatDate(r.createdAt) : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    disabled={decisionBusyId === r.id}
                    onClick={() => void decideRequest(r, "approve")}
                  >
                    <Check className="size-4" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    disabled={decisionBusyId === r.id}
                    onClick={() => void decideRequest(r, "reject")}
                  >
                    <X className="size-4" /> Reject
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!schools?.length ? (
        <p className="text-sm text-muted-foreground">No schools exist yet.</p>
      ) : (
        <div className="space-y-4">
          {schools.map((school) => {
            const isCurrent = activeSchool?.id === school.id;
            return (
              <section
                key={school.id}
                className={`surface-card overflow-hidden transition-all ${isCurrent ? "ring-2 ring-primary" : ""}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4">
                  <div
                    className="flex items-center gap-3 cursor-pointer"
                    onClick={() => void toggleExpand(school)}
                  >
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <School className="size-5" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-display text-lg font-semibold">{school.name}</p>
                        {isCurrent && (
                          <Badge variant="default" className="bg-primary text-white">
                            Active Scope
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {school.code} · {school.city || "—"} ·{" "}
                        {school.isActive ? "Active" : "Suspended"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary">
                      {(campuses[school.id] ?? []).length || 0} campuses
                    </Badge>

                    <Button
                      variant={isCurrent ? "secondary" : "default"}
                      size="sm"
                      onClick={() => {
                        if (isCurrent) {
                          clearActiveSchool();
                          toast.info("Exited School Scope");
                        } else {
                          selectSchool(school);
                          toast.success(`Active Workspace: ${school.name}`, {
                            description: "Sidebar is now showing full options for this school.",
                          });
                        }
                      }}
                    >
                      <SlidersHorizontal className="size-4" />
                      {isCurrent ? "Selected" : "Manage Workspace"}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCreating(school);
                      }}
                    >
                      <Plus className="size-4" /> Campus
                    </Button>
                  </div>
                </div>

                {expanded === school.id && (
                  <div className="border-t border-border px-5 py-3 bg-muted/20">
                    {(campuses[school.id] ?? []).length ? (
                      <ul className="divide-y divide-border rounded-lg border border-border bg-background">
                        {(campuses[school.id] ?? []).map((c) => (
                          <li
                            key={c.id}
                            className="flex items-center justify-between px-4 py-2.5 text-sm"
                          >
                            <span className="flex items-center gap-2 font-medium">
                              <Building2 className="size-4 text-primary" />
                              {c.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              Campus {c.campusNo} · {c.location || "—"}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="py-2 text-sm text-muted-foreground">
                        No campuses yet — click "+ Campus" to create one.
                      </p>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <Modal
        open={!!creating}
        onOpenChange={(open) => !open && setCreating(null)}
        title={`Add campus — ${creating?.name ?? ""}`}
        description="Create a new campus under this school."
        footer={
          <Button disabled={!campusName.trim() || busy} onClick={() => void createCampus()}>
            {busy ? "Creating..." : "Create campus"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Campus name</Label>
            <Input
              value={campusName}
              onChange={(e) => setCampusName(e.target.value)}
              placeholder="e.g. North Campus"
            />
          </div>
          <div className="space-y-2">
            <Label>Location (optional)</Label>
            <Input
              value={campusLocation}
              onChange={(e) => setCampusLocation(e.target.value)}
              placeholder="e.g. Main Road, City"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
