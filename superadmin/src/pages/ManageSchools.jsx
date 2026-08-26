/** ManageSchools — SUPERADMIN school + campus management via the backend.
 *  Schools list comes from GET /schools; campuses from
 *  GET /schools/:id/campuses; campus creation via POST. */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Building2,
  Check,
  Clock3,
  ExternalLink,
  MapPin,
  Plus,
  School,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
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
  const navigate = useNavigate();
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

  const schoolCount = schools?.length || 0;
  const pendingCount = (requests ?? []).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Schools"
        subtitle="Manage all school workspaces, branches, campuses, and superadmin scopes."
        actions={
          <Button onClick={() => navigate("/register-school")}>
            <Plus className="size-4 mr-2" /> Register New School
          </Button>
        }
      />

      {/* Top Stats Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card transition-all">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <School className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Workspaces</p>
              <p className="text-2xl font-bold font-display">{schoolCount}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card transition-all">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-warning/10 text-warning">
              <Clock3 className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Pending Requests</p>
              <p className="text-2xl font-bold font-display">{pendingCount}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card transition-all">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-success/10 text-success">
              <Building2 className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Active Scope</p>
              <p className="text-sm font-semibold truncate">
                {activeSchool?.name || "Platform Global Scope"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {activeSchool && (
        <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-primary/20">
              <School className="size-5" />
            </span>
            <div>
              <p className="font-semibold text-sm">
                Currently Managing: <span className="text-primary font-bold">{activeSchool.name}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                All sidebar navigation items (Students, Teachers, Classes, Fees) are actively scoped to this school.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => clearActiveSchool()}>
            Exit School Scope
          </Button>
        </div>
      )}

      {(requests ?? []).length > 0 && (
        <section className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
          <div className="flex items-center gap-3 border-b border-border px-5 py-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-warning/15 text-warning">
              <Clock3 className="size-5" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold">
                School creation requests ({pendingCount})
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
        <div className="rounded-3xl border border-border/80 bg-card/60 backdrop-blur-xl p-10 text-center shadow-xl space-y-5">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent text-primary border border-primary/20 shadow-inner">
            <School className="size-8" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="font-display text-xl font-bold">No school workspaces yet</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              You have a fresh database. Register your first school workspace to manage campuses, students, teachers, fee challans, and real-time revenue collection.
            </p>
          </div>
          <div className="pt-2">
            <Button
              size="lg"
              className="gap-2 shadow-lg shadow-primary/25 font-semibold"
              onClick={() => navigate("/register-school")}
            >
              <Plus className="size-4" /> Register First School Workspace
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {schools.map((school) => {
            const isCurrent = activeSchool?.id === school.id;
            return (
              <section
                key={school.id}
                className={`rounded-2xl border border-border bg-card overflow-hidden shadow-card transition-all ${
                  isCurrent ? "ring-2 ring-primary border-primary" : "hover:border-primary/30"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4">
                  <div
                    className="flex items-center gap-3 cursor-pointer"
                    onClick={() => void toggleExpand(school)}
                  >
                    <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <School className="size-6" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-display text-lg font-semibold">{school.name}</p>
                        {isCurrent && (
                          <Badge variant="default" className="bg-primary text-white font-normal text-xs">
                            Active Scope
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Code: <span className="font-mono font-semibold">{school.code}</span> · {school.city || "—"} ·{" "}
                        {school.isActive ? "Active" : "Suspended"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary" className="font-normal">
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
                          toast.success(`Entered ${school.name} Workspace`, {
                            description: "Sidebar is now scoped to this school.",
                          });
                        }
                      }}
                    >
                      {isCurrent ? "Exit Scope" : "Manage Workspace"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void toggleExpand(school)}
                    >
                      {expanded === school.id ? "Hide details" : "View branches"}
                    </Button>
                  </div>
                </div>

                {expanded === school.id && (
                  <div className="border-t border-border bg-muted/20 px-5 py-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Campuses & Branches
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setCreating(school);
                          setCampusName("");
                          setCampusLocation("");
                        }}
                      >
                        <Plus className="size-4 mr-1.5" /> Add Campus
                      </Button>
                    </div>

                    {!(campuses[school.id] ?? []).length ? (
                      <p className="text-xs text-muted-foreground py-2">
                        No additional branches recorded. Click "Add Campus" to register new campuses.
                      </p>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {(campuses[school.id] ?? []).map((c) => (
                          <div
                            key={c.id}
                            className="rounded-xl border border-border bg-card p-3.5 space-y-1 shadow-sm"
                          >
                            <p className="font-semibold text-sm">{c.name}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <MapPin className="size-3" /> {c.location || "Main campus"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Add Campus Modal */}
      <Modal
        open={!!creating}
        onOpenChange={(open) => !open && setCreating(null)}
        title={`Add Campus — ${creating?.name ?? ""}`}
        description="Register a new branch or campus location under this school."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreating(null)}>
              Cancel
            </Button>
            <Button disabled={busy || !campusName.trim()} onClick={() => void createCampus()}>
              {busy ? "Creating…" : "Create Campus"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="campus-name">Campus / Branch Name *</Label>
            <Input
              id="campus-name"
              placeholder="e.g. North Campus / Gulshan Branch"
              value={campusName}
              onChange={(e) => setCampusName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="campus-location">Location / Address</Label>
            <Input
              id="campus-location"
              placeholder="e.g. Block 5, Clifton, Karachi"
              value={campusLocation}
              onChange={(e) => setCampusLocation(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
