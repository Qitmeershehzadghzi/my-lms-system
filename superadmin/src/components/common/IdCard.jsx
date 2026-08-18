/** IdCard — printable ID card rendered from backend-generated card JSON.
 *  The QR encodes the backend qrCode value when provided. */
import { QRCodeImage } from "@/components/common/QRCodeImage";
import { Logo } from "@/components/common/Logo";
import { INSTITUTE } from "@/utils/constants";
import { initials } from "@/utils/formatters";

export function IdCard({ person }) {
  const qrValue = person.qr || person.id || "";
  const schoolName = person.schoolName || person.school?.name || INSTITUTE.name;
  const schoolTagline = person.schoolTagline || person.school?.tagline || INSTITUTE.tagline;
  const schoolCode = person.schoolCode || person.school?.code || "";

  return (
    <div className="id-card w-[350px] overflow-hidden rounded-2xl border border-border bg-card shadow-lg transition-all">
      {/* Header with School Branding */}
      <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 px-4 py-3.5 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <Logo className="size-9 shrink-0 drop-shadow" />
          <div className="leading-tight min-w-0">
            <p className="font-display text-sm font-bold truncate text-white" title={schoolName}>
              {schoolName}
            </p>
            <p className="text-[9px] uppercase tracking-widest text-emerald-300 font-medium truncate">
              {schoolTagline}
            </p>
          </div>
        </div>
        {schoolCode && (
          <span className="shrink-0 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white/10 text-emerald-200 border border-white/15">
            {schoolCode}
          </span>
        )}
      </div>

      {/* Body with Person Details & Photo */}
      <div className="flex gap-4 p-4 items-center bg-card">
        {person.photoUrl || person.photo ? (
          <img
            src={person.photoUrl || person.photo}
            alt={person.name}
            className="size-20 shrink-0 rounded-xl object-cover border border-primary/20 shadow-sm"
            onError={(e) => {
              e.currentTarget.style.display = "none";
              e.currentTarget.nextSibling.style.display = "flex";
            }}
          />
        ) : null}
        <div
          className={`flex size-20 shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 font-display text-2xl font-bold text-primary shadow-sm ${
            person.photoUrl || person.photo ? "hidden" : "flex"
          }`}
        >
          {initials(person.name)}
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
            {person.role || "Member"}
          </span>
          <p className="truncate font-display text-base font-bold text-foreground leading-snug pt-0.5">
            {person.name}
          </p>
          {person.subtitle && (
            <p className="truncate text-xs font-medium text-muted-foreground">{person.subtitle}</p>
          )}
          {person.meta && (
            <p className="truncate text-[11px] font-mono text-muted-foreground/80">{person.meta}</p>
          )}
        </div>
      </div>

      {/* Footer with QR Scan for Attendance */}
      <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/20 px-4 py-2.5">
        <div className="text-[10px] leading-relaxed text-muted-foreground">
          <p className="font-medium text-foreground">Scan at gate for attendance.</p>
          <p className="font-mono text-muted-foreground font-semibold">GR/ID: {person.id}</p>
        </div>
        <div className="bg-white p-1 rounded-lg border border-border/60 shadow-xs">
          <QRCodeImage value={qrValue} size={70} />
        </div>
      </div>
    </div>
  );
}
