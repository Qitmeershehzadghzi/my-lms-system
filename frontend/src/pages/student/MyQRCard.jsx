import { useMemo, useState } from "react";
import { Download, Printer, ScanLine, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { Logo } from "@/components/common/Logo";
import { QRCode } from "@/components/common/QRCode";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { getClass } from "@/services/classApi";
import { forUser, markBatch } from "@/services/attendanceApi";
import { INSTITUTE } from "@/utils/constants";
import { initials, formatDate } from "@/utils/formatters";

/** Student ID card with QR — printable, downloadable, with a mock self scan. */
export default function MyQRCard() {
  const { user } = useAuth();
  const { data: klass } = useFetch(() => getClass(user.classId), [user?.classId]);
  const { data: records, refetch } = useFetch(() => forUser(user.id), [user?.id]);

  const today = new Date().toISOString().slice(0, 10);
  const todayRec = useMemo(() => records?.find((r) => r.date === today), [records, today]);

  const [scanning, setScanning] = useState(false);
  const runMockScan = async () => {
    if (!user?.classId) return toast.error("No class assigned");
    setScanning(true);
    await new Promise((r) => setTimeout(r, 900));
    const hour = new Date().getHours();
    const status = hour >= 9 ? "late" : "present";
    const res = await markBatch([{ userId: user.id, classId: user.classId, date: today, status }]);
    setScanning(false);
    if (res.success) {
      toast.success(
        status === "present" ? "Marked present" : "Marked late — please arrive earlier.",
      );
      refetch();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My QR Card"
        subtitle="Show this card during attendance scans, or self check-in below."
      />

      <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start">
        {/* ID card */}
        <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-teal/50 bg-card shadow-xl">
          <div className="gradient-primary p-4 text-primary-foreground">
            <Logo />
          </div>

          <div className="flex items-start gap-4 p-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-glow text-2xl font-bold text-primary-foreground">
              {user ? initials(user.name) : "?"}
            </div>
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Student</div>
              <div className="truncate font-display text-lg font-semibold">{user?.name}</div>
              <div className="mt-1 text-xs text-muted-foreground">Roll No.</div>
              <div className="font-mono text-sm text-foreground">{user?.rollNo}</div>
            </div>
          </div>

          <div className="border-t border-border px-5 pb-2 pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Class</span>
              <span className="font-medium">{klass?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Section</span>
              <span className="font-medium">{klass?.section}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Joined</span>
              <span className="font-medium">{user?.joinedAt}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 border-t border-border p-4">
            <QRCode value={user?.id ?? ""} size={130} />
            <div className="text-xs text-muted-foreground">
              <div className="font-semibold text-foreground">{INSTITUTE.name}</div>
              <div className="mt-1 font-mono">ID: {user?.id.toUpperCase()}</div>
            </div>
          </div>

          <div className="bg-teal py-1.5 text-center text-[10px] font-semibold uppercase tracking-widest text-teal-foreground">
            {INSTITUTE.motto}
          </div>
        </div>

        {/* Actions */}
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Card>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold">Today's Check-in</h2>
                <p className="mt-1 text-xs text-muted-foreground">{formatDate(today)}</p>
              </div>
              {todayRec ? (
                <Badge
                  variant={
                    todayRec.status === "present"
                      ? "success"
                      : todayRec.status === "late"
                        ? "warning"
                        : "danger"
                  }
                >
                  {todayRec.status}
                </Badge>
              ) : (
                <Badge variant="muted">Pending</Badge>
              )}
            </div>

            {todayRec ? (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-success/10 p-3 text-sm text-success">
                <CheckCircle2 className="h-4 w-4" />
                <span>Attendance recorded for today ({todayRec.status}).</span>
              </div>
            ) : (
              <>
                <button
                  onClick={runMockScan}
                  disabled={scanning}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
                >
                  <ScanLine className={`h-4 w-4 ${scanning ? "animate-pulse" : ""}`} />
                  {scanning ? "Scanning QR…" : "Scan QR to mark attendance"}
                </button>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Simulates the classroom QR scanner. Late if scanned after 9:00 AM.
                </p>
              </>
            )}
          </Card>

          <Card>
            <h2 className="font-display text-lg font-semibold">Card Actions</h2>
            <div className="mt-3 flex flex-col gap-2">
              <button
                onClick={() => toast.success("Card downloaded")}
                className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Download className="h-4 w-4" /> Download PNG
              </button>
              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-medium hover:bg-muted"
              >
                <Printer className="h-4 w-4" /> Print
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
