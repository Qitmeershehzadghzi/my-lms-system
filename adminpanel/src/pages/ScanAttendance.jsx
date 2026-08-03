/**
 * ScanAttendance — QR attendance station.
 * Camera scanning plus a "simulate scan" fallback, with a live feed of results.
 */
import { useCallback, useState } from "react";
import { QrCode, Zap } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { QRScanner } from "@/components/scanner/QRScanner";
import { ScanFeed } from "@/components/scanner/ScanFeed";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFetch } from "@/hooks/useFetch";
import { attendanceApi } from "@/services/attendanceApi";
import { studentApi } from "@/services/studentApi";
import { teacherApi } from "@/services/teacherApi";
import { staffApi } from "@/services/staffApi";
export function ScanAttendance() {
  const [mode, setMode] = useState("student");
  const [manualId, setManualId] = useState("");
  const [feed, setFeed] = useState([]);
  const { data: students } = useFetch(() => studentApi.getStudents({ status: "active" }), []);
  const { data: teachers } = useFetch(() => teacherApi.getTeachers({ status: "active" }), []);
  const { data: staff } = useFetch(() => staffApi.getStaff(), []);
  const people =
    mode === "student" ? (students ?? []) : mode === "teacher" ? (teachers ?? []) : (staff ?? []);
  const handleScan = useCallback(
    async (code) => {
      const res = await attendanceApi.markAttendance(code.trim(), mode);
      if (!res.success) {
        toast.error(res.message, { description: `Code: ${code}` });
        return;
      }
      const { duplicate, personName, className, record } = res.data;
      if (duplicate) {
        toast.warning("Already marked today", { description: `${personName} · ${className}` });
      } else {
        toast.success(res.message, { description: `${className} · attendance recorded` });
      }
      setFeed((prev) => [
        {
          key: `${code}-${Date.now()}`,
          name: personName,
          className,
          at: record?.time ?? new Date().toISOString(),
          status: record?.status ?? "present",
          duplicate,
        },
        ...prev,
      ]);
    },
    [mode],
  );
  const simulate = () => {
    const target = manualId || people[Math.floor(Math.random() * people.length)]?.id;
    if (!target) return;
    void handleScan(target);
  };
  return (
    <div>
      <PageHeader
        title="Scan Attendance"
        subtitle="Point a QR ID card at the camera, or simulate a scan for testing."
        actions={
          <Tabs value={mode} onValueChange={(v) => setMode(v)}>
            <TabsList>
              <TabsTrigger value="student">Student</TabsTrigger>
              <TabsTrigger value="teacher">Teacher</TabsTrigger>
              <TabsTrigger value="staff">Staff</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_1fr]">
        <section className="surface-card p-5">
          <h2 className="mb-3 font-display text-xl font-semibold">
            {mode === "student" ? "Student" : mode === "teacher" ? "Teacher" : "Staff"} scanner
          </h2>
          <QRScanner onScan={handleScan} />

          <div className="mt-5 space-y-2 border-t border-border pt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Simulate a scan
            </p>
            <Select value={manualId} onValueChange={setManualId}>
              <SelectTrigger>
                <SelectValue placeholder="Random person" />
              </SelectTrigger>
              <SelectContent>
                {people.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="secondary" className="w-full" onClick={simulate}>
              <Zap className="size-4" /> Simulate scan
            </Button>
          </div>
        </section>

        <section className="surface-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold">Just marked</h2>
              <p className="text-sm text-muted-foreground">Newest scans appear on top.</p>
            </div>
            <span className="flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary">
              <QrCode className="size-3.5" /> {feed.length} this session
            </span>
          </div>
          <ScanFeed entries={feed} />
        </section>
      </div>
    </div>
  );
}
