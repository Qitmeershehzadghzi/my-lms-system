/**
 * CampusOverview — Admin sees all campuses, clicks one to view
 * its Teachers and Students in separate tabs.
 */
import { useState, useMemo } from "react";
import {
  Building2,
  Users,
  GraduationCap,
  ChevronLeft,
  Search,
  Download,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { schoolApi } from "@/services/schoolApi";
import { teacherApi } from "@/services/teacherApi";
import { studentApi } from "@/services/studentApi";
import { parentApi } from "@/services/parentApi";
import { downloadCsv } from "@/utils/formatters";

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

const TABS = [
  { key: "teachers", label: "Teachers", icon: Users },
  { key: "students", label: "Students", icon: GraduationCap },
  { key: "parents", label: "Parents", icon: UserRound },
];

function toTeacherRow(t) {
  return { ...t, status: t.isActive ? "active" : "inactive" };
}
function toStudentRow(s) {
  return { ...s, status: s.isActive ? "active" : "inactive" };
}
function toParentRow(p) {
  return { ...p, status: p.isActive ? "active" : "inactive" };
}

/* ------------------------------------------------------------------ */
/* Campus cards list                                                    */
/* ------------------------------------------------------------------ */

function CampusList({ campuses, loading, onSelect }) {
  const [search, setSearch] = useState("");

  const filtered = (campuses ?? []).filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.location || "").toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl bg-muted/50" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search campuses…"
          className="w-full rounded-xl border border-border bg-card py-2.5 pl-9 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card/60 py-16 text-center">
          <Building2 className="mx-auto mb-3 size-12 text-muted-foreground/40" />
          <p className="font-medium">No campuses found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different search or add campuses from "Manage Campuses".
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((campus) => (
            <button
              key={campus.id}
              onClick={() => onSelect(campus)}
              className="group relative flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 text-left shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0"
            >
              {/* Icon */}
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Building2 className="size-6" />
              </div>

              {/* Info */}
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{campus.name}</p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  Campus {campus.campusNo} · {campus.location || "Main Location"}
                </p>
              </div>

              {/* Status & CTA */}
              <div className="flex items-center justify-between">
                <Badge variant={campus.isActive ? "default" : "secondary"} className="text-[11px]">
                  {campus.isActive ? "Active" : "Inactive"}
                </Badge>
                <span className="text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                  View →
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Campus detail: tabs for Teachers, Students, Parents                 */
/* ------------------------------------------------------------------ */

function CampusDetail({ campus, onBack }) {
  const [activeTab, setActiveTab] = useState("teachers");

  const { data: teachers, loading: tLoading } = useFetch(
    () => teacherApi.getTeachers({ campusId: campus.id }),
    [campus.id],
  );
  const { data: students, loading: sLoading } = useFetch(
    () => studentApi.getStudents({ campusId: campus.id }),
    [campus.id],
  );
  const { data: parents, loading: pLoading } = useFetch(() => parentApi.getParents(), []);

  const teacherRows = useMemo(() => (teachers ?? []).map(toTeacherRow), [teachers]);
  const studentRows = useMemo(() => (students ?? []).map(toStudentRow), [students]);
  const parentRows = useMemo(() => (parents ?? []).map(toParentRow), [parents]);

  const teacherColumns = [
    {
      key: "name",
      header: "Teacher",
      sortable: true,
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.employeeNo || "—"}</p>
        </div>
      ),
    },
    { key: "subject", header: "Subject", sortable: true },
    {
      key: "phone",
      header: "Contact",
      cell: (row) => (
        <div className="text-xs">
          <p>{row.phone || "—"}</p>
          <p className="text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const studentColumns = [
    {
      key: "name",
      header: "Student",
      sortable: true,
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.grNumber || "—"}</p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Contact",
      cell: (row) => (
        <div className="text-xs">
          <p>{row.phone || "—"}</p>
          <p className="text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const parentColumns = [
    {
      key: "name",
      header: "Parent / Guardian",
      sortable: true,
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      cell: (row) => row.phone || "—",
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const exportTeachers = () => {
    downloadCsv(
      "teachers.csv",
      teacherRows.map((t) => ({
        employeeNo: t.employeeNo,
        name: t.name,
        subject: t.subject,
        phone: t.phone,
        email: t.email,
        status: t.status,
      })),
    );
    toast.success("Teachers exported");
  };

  const exportStudents = () => {
    downloadCsv(
      "students.csv",
      studentRows.map((s) => ({
        grNumber: s.grNumber,
        name: s.name,
        phone: s.phone,
        email: s.email,
        status: s.status,
      })),
    );
    toast.success("Students exported");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-xl">
          <ChevronLeft className="size-5" />
        </Button>
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Building2 className="size-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{campus.name}</h1>
            <p className="text-sm text-muted-foreground">
              Campus {campus.campusNo} · {campus.location || "Main Location"}
            </p>
          </div>
        </div>
        <Badge variant={campus.isActive ? "default" : "secondary"} className="ml-2">
          {campus.isActive ? "Active" : "Inactive"}
        </Badge>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          {
            label: "Teachers",
            count: teacherRows.length,
            icon: Users,
            color: "bg-blue-500/10 text-sky",
          },
          {
            label: "Students",
            count: studentRows.length,
            icon: GraduationCap,
            color: "bg-success/10 text-success",
          },
          {
            label: "Parents",
            count: parentRows.length,
            icon: UserRound,
            color: "bg-violet-500/10 text-violet-600",
          },
        ].map(({ label, count, icon: Icon, color }) => (
          <div
            key={label}
            className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            <div className={`flex size-10 items-center justify-center rounded-xl ${color}`}>
              <Icon className="size-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{count}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl bg-muted p-1 w-fit">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={[
              "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
              activeTab === key
                ? "bg-card text-foreground shadow"
                : "text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "teachers" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={exportTeachers}
              disabled={!teacherRows.length}
            >
              <Download className="size-4" /> Export teachers
            </Button>
          </div>
          <DataTable
            columns={teacherColumns}
            rows={teacherRows}
            loading={tLoading}
            rowKey={(r) => r.id}
            searchPlaceholder="Search teachers by name…"
            emptyTitle="No teachers in this campus"
            emptyDescription="Add teachers and assign them to this campus."
          />
        </div>
      )}

      {activeTab === "students" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={exportStudents}
              disabled={!studentRows.length}
            >
              <Download className="size-4" /> Export students
            </Button>
          </div>
          <DataTable
            columns={studentColumns}
            rows={studentRows}
            loading={sLoading}
            rowKey={(r) => r.id}
            searchPlaceholder="Search students by name or GR number…"
            emptyTitle="No students in this campus"
            emptyDescription="Add students and assign them to this campus."
          />
        </div>
      )}

      {activeTab === "parents" && (
        <DataTable
          columns={parentColumns}
          rows={parentRows}
          loading={pLoading}
          rowKey={(r) => r.id}
          searchPlaceholder="Search parents by name or email…"
          emptyTitle="No parents linked"
          emptyDescription="Parents are linked when students are enrolled."
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main exported component                                             */
/* ------------------------------------------------------------------ */

export function CampusOverview() {
  const { data: campuses, loading } = useFetch(() => schoolApi.getCampuses("mine"), []);
  const [selectedCampus, setSelectedCampus] = useState(null);

  return (
    <div>
      {selectedCampus ? (
        <CampusDetail campus={selectedCampus} onBack={() => setSelectedCampus(null)} />
      ) : (
        <>
          <PageHeader
            title="Campus Overview"
            subtitle="Select a campus to view its teachers, students and parents."
          />
          <CampusList campuses={campuses} loading={loading} onSelect={setSelectedCampus} />
        </>
      )}
    </div>
  );
}
