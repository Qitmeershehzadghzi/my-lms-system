import { useState, useEffect } from "react";
import { Settings as SettingsIcon, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useFetch } from "@/hooks/useFetch";
import { settingsApi } from "@/services/settingsApi";

export function Settings() {
  const { data: settingsData, refetch } = useFetch(() => settingsApi.getSettings(), []);
  const [academicYear, setAcademicYear] = useState("2026-2027");
  const [currency, setCurrency] = useState("PKR");
  const [timezone, setTimezone] = useState("Asia/Karachi");
  const [allowStudentLogin, setAllowStudentLogin] = useState(true);
  const [autoAttendance, setAutoAttendance] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (settingsData?.data) {
      const s = settingsData.data;
      if (s.academicYear) setAcademicYear(s.academicYear);
      if (s.currency) setCurrency(s.currency);
      if (s.timezone) setTimezone(s.timezone);
      if (s.allowStudentLogin !== undefined) setAllowStudentLogin(s.allowStudentLogin);
      if (s.autoAttendance !== undefined) setAutoAttendance(s.autoAttendance);
    }
  }, [settingsData]);

  const handleSave = async () => {
    setBusy(true);
    const res = await settingsApi.updateSettings({
      academicYear,
      currency,
      timezone,
      allowStudentLogin,
      autoAttendance,
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not update settings");
      return;
    }
    toast.success("System settings updated successfully");
    void refetch();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        subtitle="Manage academic year, default currency, timezone, and portal controls."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SettingsIcon className="size-5 text-primary" /> General Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label>Academic Year</Label>
              <Input
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2026-2027"
              />
            </div>
            <div className="space-y-2">
              <Label>Currency Code</Label>
              <Input
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                placeholder="PKR"
              />
            </div>
            <div className="space-y-2">
              <Label>Timezone</Label>
              <Input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="Asia/Karachi"
              />
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/20 p-4">
              <div>
                <p className="font-medium text-sm">Allow Student Login</p>
                <p className="text-xs text-muted-foreground">
                  Permit students to log into their student portal account.
                </p>
              </div>
              <Switch
                checked={allowStudentLogin}
                onCheckedChange={setAllowStudentLogin}
                aria-label="Allow student login"
              />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/20 p-4">
              <div>
                <p className="font-medium text-sm">Automated QR Gate Attendance</p>
                <p className="text-xs text-muted-foreground">
                  Automatically mark check-in time upon QR scan without manual confirmation.
                </p>
              </div>
              <Switch
                checked={autoAttendance}
                onCheckedChange={setAutoAttendance}
                aria-label="Automated QR gate attendance"
              />
            </div>
          </div>

          <Button disabled={busy} onClick={() => void handleSave()} className="mt-4">
            <Save className="size-4 mr-2" /> {busy ? "Saving..." : "Save Settings"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
