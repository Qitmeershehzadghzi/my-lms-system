/** InstituteProfileCard — editable institute identity + logo placeholder. */
import { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/common/Logo";
import { settingsApi } from "@/services/settingsApi";
export function InstituteProfileCard({ profile }) {
  const [values, setValues] = useState(profile);
  useEffect(() => setValues(profile), [profile]);
  if (!values) return null;
  const set = (patch) => setValues({ ...values, ...patch });
  return (
    <section className="surface-card p-5">
      <h2 className="font-display text-xl font-semibold">Institute profile</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Shown on ID cards, reports and printed documents.
      </p>

      <div className="mb-4 flex items-center gap-4 rounded-lg border border-dashed border-border p-4">
        <Logo className="size-14" />
        <div>
          <p className="text-sm font-medium">Institute logo</p>
          <p className="text-xs text-muted-foreground">PNG or SVG, square, at least 512×512.</p>
        </div>
        <Button
          variant="outline"
          className="ml-auto"
          onClick={() => toast.info("Logo upload will be enabled with the backend")}
        >
          <Upload className="size-4" /> Upload
        </Button>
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
        <Button
          onClick={async () => {
            const res = await settingsApi.updateProfile(values);
            toast.success(res.message);
          }}
        >
          Save profile
        </Button>
      </div>
    </section>
  );
}
