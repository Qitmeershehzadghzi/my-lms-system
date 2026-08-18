/** Topbar — glassmorphic premium header for Digitalize School System admin panel */
import { useNavigate, useLocation } from "react-router-dom";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  LogOut,
  Settings2,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { ROLES } from "@/utils/constants";
import { initials } from "@/utils/formatters";

const roleLabel = (role) =>
  ROLES[role?.toLowerCase()]?.label ??
  (role
    ? role
        .split(/[\s_-]+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : "");

/** Maps URL segments to breadcrumb labels */
const ROUTE_LABELS = {
  dashboard: "Dashboard",
  students: "Students",
  teachers: "Teachers",
  principals: "Principals",
  parents: "Parents",
  classes: "Classes",
  timetable: "Timetable",
  campuses: "Campuses",
  "campus-overview": "Campus Overview",
  scan: "Scan Attendance",
  reports: "Attendance Reports",
  exams: "Exam Schedule",
  results: "Results Overview",
  merit: "Merit List",
  fees: "Fees",
  structure: "Fee Structure",
  collection: "Fee Collection",
  due: "Due Reports",
  content: "Content Library",
  notices: "Notices",
  staff: "Staff",
  attendance: "Attendance",
  leave: "Leave Requests",
  settings: "Settings",
  "create-school": "Create School",
};

function Breadcrumb() {
  const { pathname } = useLocation();
  const segments = pathname.split("/").filter(Boolean);
  if (!segments.length) return null;

  return (
    <nav className="hidden sm:flex items-center gap-1.5 text-xs" aria-label="Breadcrumb">
      {segments.map((seg, i) => {
        const label = ROUTE_LABELS[seg] ?? seg.charAt(0).toUpperCase() + seg.slice(1);
        const isLast = i === segments.length - 1;
        return (
          <span key={seg} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="size-3 text-muted-foreground/50" />}
            <span className={isLast ? "font-semibold text-foreground" : "text-muted-foreground"}>
              {label}
            </span>
          </span>
        );
      })}
    </nav>
  );
}

export function Topbar() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    await logout();
    toast.success("Signed out successfully");
    navigate("/", { replace: true });
  };
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const roleColor = (admin?.role || "").toLowerCase().includes("principal")
    ? "oklch(0.72 0.16 155)"
    : "oklch(0.78 0.16 200)";

  return (
    <header
      className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 px-4"
      style={{
        background: "color-mix(in oklab, var(--color-background) 88%, transparent)",
        backdropFilter: "blur(20px) saturate(1.8)",
        WebkitBackdropFilter: "blur(20px) saturate(1.8)",
        borderBottom: "1px solid var(--color-border)",
        boxShadow:
          "0 1px 0 color-mix(in oklab, var(--color-primary) 8%, transparent), 0 4px 24px -8px color-mix(in oklab, var(--color-foreground) 14%, transparent)",
      }}
    >
      {/* Left: trigger + breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <SidebarTrigger
          className="shrink-0 rounded-xl border transition-colors"
          style={{
            border: "1px solid var(--color-border)",
            color: "var(--color-foreground)",
          }}
        />
        <div className="hidden sm:block">
          <Breadcrumb />
          <p
            className="flex items-center gap-1.5 text-[11px] mt-0.5"
            style={{ color: "var(--color-muted-foreground)" }}
          >
            <CalendarDays className="size-3" />
            {today}
          </p>
        </div>
      </div>

      {/* Right: theme toggle + notifications + avatar */}
      <div className="flex items-center gap-2">
        <ThemeToggle size="sm" />

        {/* Notification bell */}
        <button
          className="relative flex size-9 items-center justify-center rounded-xl transition-colors"
          style={{
            border: "1px solid var(--color-border)",
            background: "color-mix(in oklab, var(--color-muted) 50%, transparent)",
            color: "var(--color-foreground)",
          }}
          aria-label="Notifications"
        >
          <Bell className="size-4" />
          <span
            className="absolute right-1.5 top-1.5 size-2 rounded-full"
            style={{
              background: "linear-gradient(135deg, var(--color-primary), var(--color-cyan))",
              boxShadow: "0 0 6px color-mix(in oklab, var(--color-primary) 80%, transparent)",
            }}
          />
        </button>

        {/* Avatar dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="gap-2.5 rounded-xl px-1.5 pr-3 transition-all hover:bg-muted/50"
              style={{ border: "1px solid var(--color-border)" }}
            >
              {/* Avatar */}
              <span
                className="flex size-8 items-center justify-center rounded-lg text-xs font-bold text-white shadow-lg"
                style={{
                  background: "linear-gradient(135deg, oklch(0.52 0.22 262), oklch(0.7 0.17 200))",
                  boxShadow: "0 2px 8px oklch(0.52 0.22 262 / 0.4)",
                  fontSize: "0.7rem",
                }}
              >
                {initials(admin?.name ?? "A")}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span
                  className="block text-sm font-semibold"
                  style={{ color: "var(--color-foreground)" }}
                >
                  {admin?.name ?? "Admin"}
                </span>
                <span className="block text-[11px] font-medium" style={{ color: roleColor }}>
                  {roleLabel(admin?.role)}
                  {admin?.campus?.name ? ` · ${admin.campus.name}` : ""}
                </span>
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-64"
            style={{
              background: "var(--color-popover)",
              border: "1px solid var(--color-border)",
              boxShadow:
                "0 16px 48px -8px color-mix(in oklab, var(--color-foreground) 30%, transparent)",
            }}
          >
            {/* User info header */}
            <div className="px-3 py-3 border-b" style={{ borderColor: "var(--color-border)" }}>
              <div className="flex items-center gap-2.5">
                <span
                  className="flex size-10 items-center justify-center rounded-xl text-sm font-bold text-white"
                  style={{
                    background:
                      "linear-gradient(135deg, oklch(0.52 0.22 262), oklch(0.7 0.17 200))",
                  }}
                >
                  {initials(admin?.name ?? "A")}
                </span>
                <div className="min-w-0">
                  <p
                    className="font-semibold truncate"
                    style={{ color: "var(--color-foreground)", fontSize: "0.875rem" }}
                  >
                    {admin?.name ?? "Admin"}
                  </p>
                  <p
                    className="truncate text-xs"
                    style={{ color: "var(--color-muted-foreground)" }}
                  >
                    {admin?.email}
                  </p>
                </div>
              </div>
              {/* Role badge */}
              <div
                className="mt-2.5 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5"
                style={{
                  background: "color-mix(in oklab, var(--color-primary) 10%, transparent)",
                  border: "1px solid color-mix(in oklab, var(--color-primary) 18%, transparent)",
                }}
              >
                <Sparkles className="size-3" style={{ color: "var(--color-primary)" }} />
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: "var(--color-primary)" }}
                >
                  {roleLabel(admin?.role)}
                </span>
              </div>
            </div>

            <DropdownMenuSeparator style={{ borderColor: "var(--color-border)" }} />
            <DropdownMenuItem
              onClick={() => navigate("/settings")}
              className="gap-2.5 rounded-lg cursor-pointer"
              style={{ color: "var(--color-foreground)" }}
            >
              <UserRound className="size-4" style={{ color: "var(--color-primary)" }} />
              Institute Profile
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => navigate("/settings")}
              className="gap-2.5 rounded-lg cursor-pointer"
              style={{ color: "var(--color-foreground)" }}
            >
              <Settings2 className="size-4" style={{ color: "var(--color-primary)" }} />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => navigate("/settings")}
              className="gap-2.5 rounded-lg cursor-pointer"
              style={{ color: "var(--color-foreground)" }}
            >
              <ShieldCheck className="size-4" style={{ color: "var(--color-primary)" }} />
              Admin Users
            </DropdownMenuItem>
            <DropdownMenuSeparator style={{ borderColor: "var(--color-border)" }} />
            <DropdownMenuItem
              onClick={handleLogout}
              className="gap-2.5 rounded-lg cursor-pointer"
              style={{ color: "var(--color-destructive)" }}
            >
              <LogOut className="size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
