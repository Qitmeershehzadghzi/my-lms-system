import { Download, Printer, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { Logo } from "@/components/common/Logo";
import { QRCode } from "@/components/common/QRCode";
import { PendingModule } from "@/components/common/PendingModule";
import { PageHeader } from "@/components/common/PageHeader";
import { Loader } from "@/components/common/Loader";
import { useFetch } from "@/hooks/useFetch";
import { useAuth } from "@/context/AuthContext";
import { getMyIdCard, downloadIdCardPdf } from "@/services/idCardApi";
import { initials, formatDate } from "@/utils/formatters";

/**
 * My QR Card — renders the BACKEND-generated ID card JSON (GET /idcard):
 * name, GR number, role, QR data, school + campus. No fake cards.
 * The Download button streams the backend PDF (GET /idcards/:userId/pdf).
 */
export default function MyQRCard() {
  const { user } = useAuth();
  const { data: card, loading } = useFetch(() => getMyIdCard(), []);

  if (loading) return <Loader />;

  if (!card) {
    return (
      <div className="space-y-6">
        <PageHeader title="My QR Card" subtitle="Your official identity card." />
        <PendingModule title="ID card" description="No ID card could be loaded from the backend." />
      </div>
    );
  }

  const schoolName = card.school?.name;
  const campusName = card.campus?.name;
  const qrValue = card.qrCode || card.cardId || card.grNumber || "id";

  return (
    <div className="space-y-6">
      <PageHeader
        title="My QR Card"
        subtitle="Backend-issued identity card — scan at the gate once attendance is enabled."
      />

      <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start">
        {/* ID card — all fields from the backend JSON */}
        <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-teal/50 bg-card shadow-xl">
          <div className="gradient-primary p-4 text-primary-foreground">
            <Logo />
            {schoolName && <div className="mt-1 text-xs opacity-90">{schoolName}</div>}
          </div>

          <div className="flex items-start gap-4 p-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-glow text-2xl font-bold text-primary-foreground">
              {card.name ? initials(card.name) : "?"}
            </div>
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-wider text-muted-foreground capitalize">
                {card.role}
              </div>
              <div className="truncate font-display text-lg font-semibold">{card.name}</div>
              <div className="mt-1 text-xs text-muted-foreground">GR number</div>
              <div className="font-mono text-sm text-foreground">{card.grNumber}</div>
            </div>
          </div>

          <div className="border-t border-border px-5 pb-2 pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">School</span>
              <span className="font-medium">{schoolName ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Campus</span>
              <span className="font-medium">{campusName ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Issued</span>
              <span className="font-medium">{card.issuedAt ? formatDate(card.issuedAt) : "—"}</span>
            </div>
            {card.valid === false && (
              <div className="mt-2">
                <Badge variant="danger">Card inactive</Badge>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-4 border-t border-border p-4">
            <QRCode value={qrValue} size={130} />
            <div className="text-xs text-muted-foreground">
              <div className="font-semibold text-foreground">{schoolName ?? "School"}</div>
              <div className="mt-1 font-mono">ID: {card.cardId}</div>
            </div>
          </div>

          <div className="bg-teal py-1.5 text-center text-[10px] font-semibold uppercase tracking-widest text-teal-foreground">
            School identity card
          </div>
        </div>

        {/* Actions */}
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Card>
            <h2 className="font-display text-lg font-semibold">Card Actions</h2>
            <div className="mt-3 flex flex-col gap-2">
              <button
                onClick={async () => {
                  if (!user?.id) {
                    toast.error("Cannot download — account id missing");
                    return;
                  }
                  const res = await downloadIdCardPdf(user.id, `${card.grNumber || "id-card"}.pdf`);
                  if (!res.success) toast.error(res.message || "Could not download");
                  else
                    toast.success("Card downloaded", {
                      description: "PDF generated by the backend",
                    });
                }}
                className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Download className="h-4 w-4" /> Download PDF
              </button>
              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-medium hover:bg-muted"
              >
                <Printer className="h-4 w-4" /> Print
              </button>
            </div>
          </Card>

          <div className="flex items-start gap-2 rounded-lg bg-success/10 p-3 text-sm text-success">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              ID card issued by the backend — QR, GR number and school are live. Download gets the
              printable PDF straight from the server.
            </span>
          </div>

          <PendingModule
            title="Gate scan / attendance"
            description="QR attendance scanning will be available once the attendance module is implemented on the backend."
          />
        </div>
      </div>
    </div>
  );
}
