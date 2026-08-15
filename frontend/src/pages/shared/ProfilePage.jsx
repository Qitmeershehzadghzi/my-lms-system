import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { getMe } from "@/services/authApi";
import { initials } from "@/utils/formatters";

/**
 * Profile page shared by all three roles. Fetches the live profile from
 * GET /auth/me (backend user + school + campus) and saves edits via
 * PUT /auth/update-profile.
 */
export function ProfilePage({ subtitle }) {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState(user);
  const [form, setForm] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getMe().then((res) => {
      if (res.success && res.data) {
        setProfile(res.data);
        setForm({
          name: res.data.name ?? "",
          email: res.data.email ?? "",
          phone: res.data.phone ?? "",
        });
      }
    });
  }, []);

  if (!profile && !user) return null;

  const current = profile ?? user;

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateUser(form);
    setSaving(false);
    if (!res.success) {
      toast.error(res.message || "Could not update profile");
      return;
    }
    toast.success("Profile updated");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" subtitle={subtitle} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col items-center p-6 text-center">
          <div className="relative">
            <span className="absolute inset-0 rounded-full bg-primary/15 blur-xl" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full gradient-primary text-3xl font-bold text-primary-foreground shadow-md">
              {initials(current.name)}
            </div>
          </div>
          <div className="mt-4 font-display text-xl font-semibold">{current.name}</div>
          <Badge variant="teal" className="mt-1 capitalize">
            {current.role}
          </Badge>

          <div className="mt-5 w-full space-y-2.5 rounded-xl bg-muted/50 p-4 text-left text-xs">
            {[
              ["Email", current.email],
              ["Phone", current.phone || "—"],
              ["Joined", current.joinedAt],
              ...(current.grNumber ? [["GR number", current.grNumber]] : []),
              ...(current.employeeNo ? [["Employee No.", current.employeeNo]] : []),
              ...(current.subject ? [["Subject", current.subject]] : []),
              ...(current.school?.name ? [["School", current.school.name]] : []),
              ...(current.campus?.name ? [["Campus", current.campus.name]] : []),
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <span className="shrink-0 text-muted-foreground">{k}</span>
                <span className="min-w-0 truncate font-medium text-foreground">{v || "—"}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Edit information</h2>
          <form onSubmit={onSave} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="field-label">Full name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="field"
              />
            </div>
            <div>
              <label className="field-label">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="field"
              />
            </div>
            <div>
              <label className="field-label">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="field"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="shine inline-flex h-10 items-center rounded-xl gradient-brand px-5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
              <Link
                to="/change-password"
                className="inline-flex h-10 items-center rounded-xl border border-input bg-card px-5 text-sm font-medium transition-colors hover:bg-muted"
              >
                Change password
              </Link>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
