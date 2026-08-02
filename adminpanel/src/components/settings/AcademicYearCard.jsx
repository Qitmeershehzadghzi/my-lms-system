/** AcademicYearCard — view and switch the active academic year. */
import { CalendarRange, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { settingsApi } from "@/services/settingsApi";
export function AcademicYearCard({ years, onChanged }) {
  const setCurrent = async (id) => {
    const res = await settingsApi.setCurrentYear(id);
    toast.success(res.message);
    onChanged();
  };
  return (
    <section className="surface-card p-5">
      <div className="mb-4 flex items-center gap-2">
        <CalendarRange className="size-5 text-primary" />
        <div>
          <h2 className="font-display text-xl font-semibold">Academic year</h2>
          <p className="text-sm text-muted-foreground">
            Reports and records are scoped to the current year.
          </p>
        </div>
      </div>

      <ul className="divide-y divide-border rounded-lg border border-border">
        {years.map((y) => (
          <li key={y.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-sm font-medium">{y.name}</p>
              <p className="text-xs text-muted-foreground">
                {y.startDate} → {y.endDate}
              </p>
            </div>
            {y.current ? (
              <Badge className="gap-1 bg-primary-soft text-primary">
                <Check className="size-3" /> Current
              </Badge>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setCurrent(y.id)}>
                Make current
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
