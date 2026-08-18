import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  Clock3,
  LogOut,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { schoolApi } from "@/services/schoolApi";
import { formatDate } from "@/utils/formatters";

const EMPTY = { name: "", city: "", address: "", contactPhone: "", tagline: "" };

/**
 * CreateSchool — the ADMIN school-creation flow.
 *
 * Admins CANNOT create a school directly: submitting the form sends a
 * school-creation REQUEST to the platform Super Admin. When the request is
 * approved, the backend creates the school + first campus and links the admin,
 * who then signs in again to continue. Super Admins create schools directly
 * from /register-school instead.
 */
export function CreateSchool() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [request, setRequest] = useState(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);

  // Only an admin WITHOUT a school yet can use this page.
  useEffect(() => {
    if (admin && admin.role === "admin" && admin.schoolId) {
      navigate("/dashboard", { replace: true });
    }
  }, [admin, navigate]);

  const loadRequest = async () => {
    const res = await schoolApi.getMySchoolRequest().catch(() => null);
    if (res && res.success) setRequest(res.data);
  };

  // Fetch the current request on mount.
  useEffect(() => {
    void loadRequest();
  }, []);

  // Poll while a request is pending so approval is picked up automatically.
  useEffect(() => {
    if (!request || request.status !== "pending") return;
    const id = setInterval(() => void loadRequest(), 15000);
    return () => clearInterval(id);
  }, [request]);

  // Non-admin users belong on the dashboard.
  if (admin && admin.role !== "admin") return <Navigate to="/dashboard" replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("School name is required");
      return;
    }
    setBusy(true);
    const res = await schoolApi.createSchoolRequest({
      schoolName: form.name.trim(),
      city: form.city.trim(),
      address: form.address.trim(),
      contactEmail: admin?.email,
      contactPhone: form.contactPhone.trim(),
      tagline: form.tagline.trim(),
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not submit the request");
      return;
    }
    toast.success("School request submitted", {
      description: "It will appear for the platform Super Admin to approve.",
    });
    setRequest(res.data);
  };

  const signOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  // ── Status screens ─────────────────────────────────────────────────────
  if (request && request.status !== "rejected") {
    const pending = request.status === "pending";
    const Icon = pending ? Clock3 : CheckCircle2;
    return (
      <div className="mx-auto max-w-xl">
        <PageHeader title="Your school request" subtitle="Platform approval status." />
        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <span
            className={`mx-auto flex size-14 items-center justify-center rounded-2xl ${
              pending ? "bg-warning/15 text-warning" : "bg-success/15 text-success"
            }`}
          >
            <Icon className="size-7" />
          </span>
          <h2 className="mt-4 text-center font-display text-xl font-semibold">
            {pending ? "Awaiting approval" : "Approved!"}
          </h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            {pending
              ? `Your request for "${request.schoolName}" has been submitted to the platform Super Admin. You will be able to continue as soon as it is approved.`
              : `Your school "${request.schoolName}" is ready. Please sign out and sign in again so your session picks up the new school.`}
          </p>

          <div className="mt-5 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <span>School</span>
              <span className="font-medium text-foreground">{request.schoolName}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Submitted</span>
              <span>{request.createdAt ? formatDate(request.createdAt) : "—"}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Status</span>
              <span className={`font-medium ${pending ? "text-warning" : "text-success"}`}>
                {request.status}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2">
            {pending && (
              <Button
                onClick={async () => {
                  setChecking(true);
                  await loadRequest();
                  setChecking(false);
                }}
                disabled={checking}
              >
                <RefreshCw className={`size-4 ${checking ? "animate-spin" : ""}`} />
                {checking ? "Checking..." : "Check status"}
              </Button>
            )}
            {!pending && (
              <Button onClick={() => void signOut()}>
                <LogOut className="size-4" /> Sign in again
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (request && request.status === "rejected") {
    return (
      <div className="mx-auto max-w-xl">
        <PageHeader title="Your school request" subtitle="Platform approval status." />
        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
            <XCircle className="size-7" />
          </span>
          <h2 className="mt-4 text-center font-display text-xl font-semibold">Request declined</h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            The platform Super Admin did not approve the request for{" "}
            <span className="font-medium text-foreground">{request.schoolName}</span>.
            {request.rejectReason ? (
              <span className="mt-1 block text-xs">Reason: {request.rejectReason}</span>
            ) : null}
          </p>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            You can adjust the details below and submit a new request.
          </p>
        </div>
        <SchoolForm admin={admin} busy={busy} form={form} set={set} submit={submit} />
      </div>
    );
  }

  // ── Submission form ────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Create your school"
        subtitle="Submit a school-creation request — the platform Super Admin approves it before your school goes live."
      />
      <SchoolForm admin={admin} busy={busy} form={form} set={set} submit={submit} />
    </div>
  );
}

function SchoolForm({ admin, busy, form, set, submit }) {
  return (
    <form onSubmit={submit} className="rounded-2xl border bg-card p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-2 rounded-lg bg-primary-soft/50 p-3 text-xs text-primary">
        <Sparkles className="size-4 shrink-0" />A 2-letter school code (e.g. AK for “AK Academy”) is
        generated automatically when approved, along with the first campus.
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label>School name *</Label>
          <Input
            value={form.name}
            onChange={set("name")}
            required
            placeholder="e.g. AK Academy"
            autoFocus
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>City</Label>
            <Input value={form.city} onChange={set("city")} placeholder="e.g. Lahore" />
          </div>
          <div className="space-y-2">
            <Label>Contact phone</Label>
            <Input
              value={form.contactPhone}
              onChange={set("contactPhone")}
              placeholder="+92 3xx xxxxxxx"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Address</Label>
          <Input value={form.address} onChange={set("address")} placeholder="Main Road, City" />
        </div>

        <div className="space-y-2">
          <Label>Tagline (optional)</Label>
          <Input
            value={form.tagline}
            onChange={set("tagline")}
            placeholder="e.g. Learning · Growth · Excellence"
          />
        </div>

        <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          The school admin account ({admin?.email}) will be linked to the school once approved.
        </div>

        <Button type="submit" className="w-full" disabled={busy || !form.name.trim()}>
          <Building2 className="size-4" />
          {busy ? "Submitting..." : "Submit school request"}
        </Button>
      </div>
    </form>
  );
}
