/** InstituteProfileCard — editable school identity backed by PUT /schools/:id. */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/common/Logo";
import { schoolApi } from "@/services/schoolApi";

export function InstituteProfileCard({ school }) {
  const [values, setValues] = useState(null);

  useEffect(() => {
    if (!school) return;
    setValues({
      name: school.name ?? "",
      tagline: school.tagline ?? "",
      email: school.contactEmail ?? "",
      phone: school.contactPhone ?? "",
      address: school.address ?? "",
      city: school.city ?? "",
    });
  }, [school]);

  if (!school) {
    return (
      <section className="surface-card p-5">
        <h2 className="font-display text-xl font-semibold">Institute profile</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          No school is linked to this account yet.
        </p>
      </section>
    );
  }
  if (!values) return null;

  const set = (patch) => setValues((v) => ({ ...v, ...patch }));

  const save = async () => {
    const res = await schoolApi.updateSchool(school.id, {
      name: values.name,
      tagline: values.tagline,
      contactEmail: values.email,
      contactPhone: values.phone,
      address: values.address,
      city: values.city,
    });
    if (!res.success) {
      toast.error(res.message || "Could not save school profile");
      return;
    }
    toast.success(res.message || "School profile updated");
  };

  return (
    <section className="surface-card p-5">
      <h2 className="font-display text-xl font-semibold">Institute profile</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Shown on ID cards, reports and printed documents. Saved via the backend.
      </p>

      <div className="mb-4 flex items-center gap-4 rounded-lg border border-dashed border-border p-4">
        <Logo className="size-14" />
        <div>
          <p className="text-sm font-medium">School code: {school.code}</p>
          <p className="text-xs text-muted-foreground">
            Logo upload is pending backend implementation.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="i-name">Institute name</Label>
          <Input id="i-name" value={values.name} onChange={(e) => set({ name: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="i-tag">Tagline</Label>
          <Input
            id="i-tag"
            value={values.tagline}
            onChange={(e) => set({ tagline: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="i-email">Email</Label>
          <Input
            id="i-email"
            value={values.email}
            onChange={(e) => set({ email: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="i-phone">Phone</Label>
          <Input
            id="i-phone"
            value={values.phone}
            onChange={(e) => set({ phone: e.target.value })}
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="i-addr">Address</Label>
          <Textarea
            id="i-addr"
            rows={2}
            value={values.address}
            onChange={(e) => set({ address: e.target.value })}
          />
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <Button onClick={save}>Save profile</Button>
      </div>
    </section>
  );
}
