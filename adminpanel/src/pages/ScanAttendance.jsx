import { useState } from "react";
import { QrCode, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { attendanceApi } from "@/services/attendanceApi";

export function ScanAttendance() {
  const [qrCode, setQrCode] = useState("");
  const [scanStatus, setScanStatus] = useState("present");
  const [busy, setBusy] = useState(false);
  const [lastScanned, setLastScanned] = useState(null);

  const handleScan = async (e) => {
    if (e) e.preventDefault();
    if (!qrCode.trim()) {
      toast.error("Please enter or scan a QR code string");
      return;
    }
    setBusy(true);
    const res = await attendanceApi.scanQr(qrCode.trim(), scanStatus);
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Attendance scan failed");
      return;
    }

    toast.success(res.message || "Attendance marked successfully");
    setLastScanned(res.data);
    setQrCode("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scan Attendance"
        subtitle="Mark attendance using student / staff QR code string."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="size-5 text-primary" /> QR Scanner Gate
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleScan} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Scan Status
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { st: "present", label: "Present", color: "bg-success text-white" },
                    { st: "absent", label: "Absent", color: "bg-destructive text-white" },
                    { st: "late", label: "Late", color: "bg-amber text-white" },
                    { st: "leave", label: "Leave", color: "bg-sky text-white" },
                  ].map(({ st, label, color }) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setScanStatus(st)}
                      className={`py-1.5 px-2 rounded text-xs font-semibold uppercase transition border ${
                        scanStatus === st
                          ? `${color} border-transparent ring-2 ring-primary`
                          : "bg-muted/50 text-foreground hover:bg-muted"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground">
                  QR Code String / Card Scanner input
                </label>
                <Input
                  value={qrCode}
                  onChange={(e) => setQrCode(e.target.value)}
                  placeholder="Scan or paste QR code string..."
                  autoFocus
                  className="mt-1"
                />
              </div>
              <Button type="submit" disabled={!qrCode.trim() || busy} className="w-full">
                {busy ? "Processing..." : `Submit Scan (${scanStatus.toUpperCase()})`}
              </Button>
            </form>
          </CardContent>
        </Card>

        {lastScanned && (
          <Card
            className={
              lastScanned.alreadyMarked
                ? "border-amber/30 bg-amber-soft/40"
                : "border-success/30 bg-success/10"
            }
          >
            <CardHeader>
              <CardTitle
                className={`flex items-center gap-2 ${lastScanned.alreadyMarked ? "text-amber" : "text-success"}`}
              >
                {lastScanned.alreadyMarked ? (
                  <AlertCircle className="size-5" />
                ) : (
                  <CheckCircle2 className="size-5" />
                )}
                {lastScanned.alreadyMarked ? "Attendance Updated" : "Attendance Verified"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <strong>Name:</strong> {lastScanned.user?.name}
              </p>
              <p>
                <strong>GR Number:</strong> {lastScanned.user?.grNumber || "N/A"}
              </p>
              <p>
                <strong>Role:</strong> {lastScanned.user?.role?.toUpperCase()}
              </p>
              <p>
                <strong>Check-in Time:</strong> {lastScanned.attendance?.checkInTime || "Just now"}
              </p>
              <p>
                <strong>Status:</strong>{" "}
                <span className="font-semibold uppercase">
                  {lastScanned.attendance?.status || "PRESENT"}
                </span>
              </p>
              {lastScanned.alreadyMarked && (
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-2 font-medium">
                  Note: A record for today already existed for this person and was updated.
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
