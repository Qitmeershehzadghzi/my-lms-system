/** IdCard — printable ID card with photo placeholder, QR code and branding. */
import { QRCodeImage } from "@/components/common/QRCodeImage";
import { Logo } from "@/components/common/Logo";
import { INSTITUTE } from "@/utils/constants";
import { initials } from "@/utils/formatters";

export interface IdCardData {
  id: string;
  name: string;
  subtitle: string;
  meta: string;
  role: "Student" | "Teacher";
}

export function IdCard({ person }: { person: IdCardData }) {
  return (
    <div className="id-card w-[340px] overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-2 bg-primary-dark px-4 py-3 text-primary-foreground">
        <Logo className="size-8" />
        <div className="leading-tight">
          <p className="font-display text-base font-semibold">{INSTITUTE.name}</p>
          <p className="text-[10px] uppercase tracking-widest text-gold">{INSTITUTE.tagline}</p>
        </div>
      </div>
      <div className="flex gap-4 p-4">
        <div className="flex size-24 shrink-0 items-center justify-center rounded-lg bg-primary-soft font-display text-2xl font-semibold text-primary">
          {initials(person.name)}
        </div>
        <div className="min-w-0 flex-1 text-sm">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{person.role}</p>
          <p className="truncate font-display text-lg font-semibold">{person.name}</p>
          <p className="truncate text-muted-foreground">{person.subtitle}</p>
          <p className="truncate text-xs text-muted-foreground">{person.meta}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
        <div className="text-[10px] leading-snug text-muted-foreground">
          <p>Scan at the gate to mark attendance.</p>
          <p>ID: {person.id}</p>
        </div>
        <QRCodeImage value={person.id} size={84} />
      </div>
    </div>
  );
}
