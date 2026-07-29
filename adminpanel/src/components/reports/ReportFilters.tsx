/** ReportFilters — filter bar for the attendance reports page. */
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface ReportFilterState {
  classId: string;
  status: string;
  personType: string;
  personId: string;
  from: string;
  to: string;
}

interface Props {
  value: ReportFilterState;
  onChange: (patch: Partial<ReportFilterState>) => void;
  onReset: () => void;
  classes: { id: string; name: string }[];
  people: { id: string; name: string }[];
}

export function ReportFilters({ value, onChange, onReset, classes, people }: Props) {
  return (
    <div className="surface-card mb-4 grid gap-3 p-4 md:grid-cols-3 xl:grid-cols-6">
      <div className="space-y-1.5">
        <Label className="text-xs">Class</Label>
        <Select value={value.classId} onValueChange={(v) => onChange({ classId: v })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All classes</SelectItem>
            {classes.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">Person type</Label>
        <Select value={value.personType} onValueChange={(v) => onChange({ personType: v, personId: "all" })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Everyone</SelectItem>
            <SelectItem value="student">Students</SelectItem>
            <SelectItem value="teacher">Teachers</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">Individual</Label>
        <Select value={value.personId} onValueChange={(v) => onChange({ personId: v })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Anyone</SelectItem>
            {people.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">Status</Label>
        <Select value={value.status} onValueChange={(v) => onChange({ status: v })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="present">Present</SelectItem>
            <SelectItem value="late">Late</SelectItem>
            <SelectItem value="absent">Absent</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs" htmlFor="from">
          From
        </Label>
        <Input id="from" type="date" value={value.from} onChange={(e) => onChange({ from: e.target.value })} />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs" htmlFor="to">
          To
        </Label>
        <div className="flex gap-2">
          <Input id="to" type="date" value={value.to} onChange={(e) => onChange({ to: e.target.value })} />
          <Button variant="ghost" onClick={onReset}>
            Reset
          </Button>
        </div>
      </div>
    </div>
  );
}
