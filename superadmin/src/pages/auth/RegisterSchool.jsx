import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Building2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/hooks/useAuth";

export function RegisterSchool() {
  const { registerSchool } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    schoolName: "",
    ownerName: "",
    email: "",
    password: "",
    city: "",
    phone: "",
  });
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const result = await registerSchool(form);
    setBusy(false);
    if (!result.success) return toast.error(result.message || "Could not create school account");
    const tempPassword = result.data?.tempPassword;
    toast.success("School workspace created", {
      description: tempPassword
        ? `${result.data?.school?.name ?? "New school"} — admin temporary password: ${tempPassword}`
        : "Temporary credentials were returned for the new admin.",
    });
    // Super admin stays in platform scope to create more schools.
    navigate("/", { replace: true });
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <Logo className="size-10" />
          <div>
            <h1 className="font-display text-2xl font-semibold">Create your school workspace</h1>
            <p className="text-sm text-muted-foreground">
              Your account will become this school’s administrator.
            </p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="School name"
              value={form.schoolName}
              change={set("schoolName")}
              required
            />
            <Field label="Your name" value={form.ownerName} change={set("ownerName")} required />
          </div>
          <Field
            label="Work email"
            type="email"
            value={form.email}
            change={set("email")}
            required
          />
          <div className="space-y-2">
            <Label>Password</Label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={set("password")}
                required
                className="pr-9"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <span className="text-xs text-muted-foreground">At least 8 characters</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City" value={form.city} change={set("city")} />
            <Field label="Phone" value={form.phone} change={set("phone")} />
          </div>
          <Button className="w-full" disabled={busy}>
            {busy ? (
              "Creating workspace..."
            ) : (
              <>
                <Building2 className="size-4" /> Create school workspace
              </>
            )}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link className="font-medium text-primary hover:underline" to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
function Field({ label, type = "text", value, change, required, hint }) {
  return (
    <label className="block space-y-2">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={change} required={required} />
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}
