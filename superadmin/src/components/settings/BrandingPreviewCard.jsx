/** BrandingPreviewCard — read-only preview of the school theme tokens. */
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/common/StatusBadge";
const SWATCHES = [
  { label: "Primary blue", varName: "--primary" },
  { label: "Deep blue", varName: "--primary-dark" },
  { label: "Teal accent", varName: "--teal" },
  { label: "Surface", varName: "--card" },
];
export function BrandingPreviewCard() {
  return (
    <section className="surface-card p-5">
      <h2 className="font-display text-xl font-semibold">Branding & theme</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        The palette applied across the portal, ID cards and printed reports.
      </p>

      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        {SWATCHES.map((s) => (
          <div key={s.varName} className="rounded-lg border border-border p-2">
            <div className="h-12 rounded-md" style={{ background: `var(${s.varName})` }} />
            <p className="mt-2 text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/40 p-4">
        <Button>Primary action</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <StatusBadge status="present" />
        <StatusBadge status="late" />
        <StatusBadge status="absent" />
      </div>
    </section>
  );
}
