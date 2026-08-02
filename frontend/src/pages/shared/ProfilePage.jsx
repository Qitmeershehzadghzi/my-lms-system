import { useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { initials } from "@/utils/formatters";

/**
 * Profile page shared by all three roles. Role-specific fields (roll no,
 * subject, linked children) are rendered conditionally.
 */
export function ProfilePage({ subtitle }) {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  });
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    await updateUser(form);
    setSaving(false);
    toast.success("Profile updated");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Profile</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col items-center text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full gradient-primary text-3xl font-bold text-primary-foreground shadow-md">
            {initials(user.name)}
          </div>
          <div className="mt-4 font-display text-xl font-semibold">{user.name}</div>
          <Badge variant="teal" className="mt-1 capitalize">
            {user.role}
          </Badge>
          <div className="mt-4 w-full rounded-lg bg-muted p-3 text-left text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="max-w-[60%] truncate">{user.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Phone</span>
              <span>{user.phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Joined</span>
              <span>{user.joinedAt}</span>
            </div>
            {user.rollNo && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Roll No.</span>
                <span>{user.rollNo}</span>
              </div>
            )}
            {user.employeeId && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Employee ID</span>
                <span>{user.employeeId}</span>
              </div>
            )}
            {user.subject && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subject</span>
                <span>{user.subject}</span>
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Edit information</h2>
          <form onSubmit={onSave} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm sm:col-span-2">
              <div className="mb-1 font-medium">Full name</div>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-3 py-2"
              />
            </label>
            <label className="text-sm">
              <div className="mb-1 font-medium">Email</div>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-3 py-2"
              />
            </label>
            <label className="text-sm">
              <div className="mb-1 font-medium">Phone</div>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-3 py-2"
              />
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
