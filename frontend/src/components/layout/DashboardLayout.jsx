import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarCheck,
  BookOpen,
  QrCode,
  User as UserIcon,
  Users,
  Upload,
  ClipboardList,
  GraduationCap,
  ClipboardEdit,
  BookMarked,
  Megaphone,
  FileText,
  ListChecks,
  Wallet,
  MessageSquare,
  Sparkles,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { useRealtime } from "@/context/RealtimeContext";
import { cn } from "@/lib/utils";
import { initials } from "@/utils/formatters";

const STUDENT_NAV = [
  { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/student/attendance", label: "My Attendance", icon: CalendarCheck },
  { to: "/student/timetable", label: "Timetable", icon: BookOpen },
  { to: "/student/content", label: "Class Content", icon: FileText },
  { to: "/student/homework", label: "Homework", icon: ClipboardList },
  { to: "/student/exam-results", label: "Exam Results", icon: GraduationCap },
  { to: "/student/weak-topics", label: "Weak-Topic Report", icon: Sparkles, tag: "AI Soon" },
  { to: "/student/library", label: "Library", icon: BookMarked, tag: "v2 Soon" },
  { to: "/student/qr", label: "My QR Card", icon: QrCode },
  { to: "/student/notices", label: "Notices", icon: Megaphone },
  { to: "/student/profile", label: "Profile", icon: UserIcon },
];

const TEACHER_NAV = [
  { to: "/teacher/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/teacher/classes", label: "My Classes", icon: Users },
  { to: "/teacher/timetable", label: "Timetable", icon: BookOpen },
  { to: "/teacher/upload", label: "Upload Content", icon: Upload },
  { to: "/teacher/homework", label: "Post Homework", icon: ClipboardList },
  { to: "/teacher/grade-homework", label: "Grade Homework", icon: ListChecks },
  { to: "/teacher/mark", label: "Mark Attendance", icon: ClipboardEdit },
  { to: "/teacher/marks", label: "Enter Marks", icon: GraduationCap },
  { to: "/teacher/weak-topics", label: "Weak-Topic Reports", icon: Sparkles, tag: "AI Soon" },
  { to: "/teacher/attendance", label: "My Attendance", icon: CalendarCheck },
  { to: "/teacher/salary-slips", label: "Salary Slips", icon: Wallet, tag: "v2 Soon" },
  { to: "/teacher/lesson-plans", label: "Lesson Plans", icon: BookMarked, tag: "v2 Soon" },
  { to: "/teacher/notices", label: "Notices", icon: Megaphone },
  { to: "/teacher/messages", label: "Messages", icon: MessageSquare },
  { to: "/teacher/profile", label: "Profile", icon: UserIcon },
];

const PARENT_NAV = [
  { to: "/parent/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/parent/child-attendance", label: "Child Attendance", icon: CalendarCheck },
  { to: "/parent/child-results", label: "Child Results", icon: GraduationCap },
  { to: "/parent/child-weak-topics", label: "Weak-Topic Report", icon: Sparkles, tag: "AI Soon" },
  { to: "/parent/fee-status", label: "Fee Status", icon: Wallet },
  { to: "/parent/notices", label: "Notices", icon: Megaphone },
  { to: "/parent/messages", label: "Messages", icon: MessageSquare },
  { to: "/parent/profile", label: "Profile", icon: UserIcon },
];

const NAVS = { student: STUDENT_NAV, teacher: TEACHER_NAV, parent: PARENT_NAV };

/* Role-specific accent color for the portal */
const ROLE_ACCENT = {
  student: { from: "oklch(0.52 0.22 262)", to: "oklch(0.7 0.17 200)" },
  teacher: { from: "oklch(0.52 0.22 155)", to: "oklch(0.72 0.16 200)" },
  parent: { from: "oklch(0.55 0.21 293)", to: "oklch(0.7 0.17 200)" },
};

export function DashboardLayout({ children, role }) {
  const nav = NAVS[role] ?? [];
  const bottomNav = nav.slice(0, 5);
  const { user, signOut } = useAuth();
  const { unread } = useRealtime();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const accent = ROLE_ACCENT[role] || ROLE_ACCENT.student;

  const SidebarEl = (
    <aside
      className="flex h-full w-64 flex-col"
      style={{
        background:
          "linear-gradient(180deg, color-mix(in oklab, var(--color-sidebar) 96%, var(--color-primary) 4%) 0%, var(--color-sidebar) 55%, color-mix(in oklab, var(--color-sidebar) 93%, var(--color-primary-dark) 7%) 100%)",
        borderRight: "1px solid var(--color-sidebar-border)",
      }}
    >
      {/* Logo area + theme toggle */}
      <div
        className="flex items-center justify-between px-5 py-4"
        style={{ borderBottom: "1px solid var(--color-sidebar-border)" }}
      >
        <Logo className="size-9" />
        <ThemeToggle size="sm" />
      </div>

      {/* Nav links */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {nav.map((item) => {
          const active = pathname === item.to;
          const isMessages = item.to.includes("/messages");
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
              )}
              style={
                active
                  ? {
                      background: `linear-gradient(135deg, ${accent.from}28, ${accent.to}1a)`,
                      color: "var(--color-sidebar-primary)",
                      border: `1px solid ${accent.from}30`,
                      boxShadow: `0 2px 8px ${accent.from}25`,
                    }
                  : {
                      color:
                        "color-mix(in oklab, var(--color-sidebar-foreground) 72%, transparent)",
                      border: "1px solid transparent",
                    }
              }
            >
              {/* Active left pill */}
              {active && (
                <span
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full"
                  style={{
                    background: `linear-gradient(180deg, ${accent.from}, ${accent.to})`,
                    boxShadow: `0 0 8px ${accent.from}90`,
                  }}
                />
              )}
              <item.icon
                className={cn(
                  "size-4 transition-all duration-200",
                  active ? "scale-110" : "group-hover:scale-105",
                )}
                style={active ? { color: "var(--color-sidebar-primary)" } : {}}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {item.tag && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-semibold tracking-wide uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30 shrink-0">
                  {item.tag}
                </span>
              )}
              {isMessages && unread > 0 && (
                <span
                  className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white shadow-sm"
                  style={{ background: `linear-gradient(135deg, ${accent.from}, ${accent.to})` }}
                >
                  {unread}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User profile footer */}
      <div className="p-3" style={{ borderTop: "1px solid var(--color-sidebar-border)" }}>
        <div
          className="mb-2.5 flex items-center gap-3 rounded-xl p-3"
          style={{
            background: "color-mix(in oklab, var(--color-primary) 8%, transparent)",
            border: "1px solid color-mix(in oklab, var(--color-primary) 16%, transparent)",
          }}
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white shadow-md"
            style={{
              background: `linear-gradient(135deg, ${accent.from}, ${accent.to})`,
              boxShadow: `0 2px 8px ${accent.from}45`,
            }}
          >
            {user ? initials(user.name) : "?"}
          </div>
          <div className="min-w-0">
            <div
              className="truncate text-sm font-semibold"
              style={{ color: "var(--color-sidebar-foreground)" }}
            >
              {user?.name}
            </div>
            <div
              className="truncate text-[11px] capitalize font-medium"
              style={{ color: "var(--color-sidebar-primary)" }}
            >
              {role} {user?.campus?.name ? `· ${user.campus.name}` : ""}
            </div>
          </div>
        </div>
        <button
          onClick={signOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200"
          style={{
            background: "color-mix(in oklab, var(--color-destructive) 7%, transparent)",
            border: "1px solid color-mix(in oklab, var(--color-destructive) 16%, transparent)",
            color: "var(--color-destructive)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background =
              "color-mix(in oklab, var(--color-destructive) 14%, transparent)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background =
              "color-mix(in oklab, var(--color-destructive) 7%, transparent)";
          }}
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div
      className="flex min-h-screen"
      style={{
        background:
          "linear-gradient(160deg, color-mix(in oklab, var(--color-background) 97%, var(--color-primary) 3%) 0%, var(--color-background) 50%, color-mix(in oklab, var(--color-background) 96%, var(--color-primary-dark) 4%) 100%)",
      }}
    >
      {/* Desktop sidebar */}
      <div className="hidden md:block">{SidebarEl}</div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0"
            style={{ background: "oklch(0.05 0.02 262 / 0.6)", backdropFilter: "blur(4px)" }}
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 shadow-2xl w-64 animate-slide-in-left">
            {SidebarEl}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile topbar */}
        <header
          className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 md:hidden"
          style={{
            background: "color-mix(in oklab, var(--color-background) 88%, transparent)",
            backdropFilter: "blur(20px) saturate(1.8)",
            borderBottom: "1px solid var(--color-border)",
            boxShadow:
              "0 4px 24px -8px color-mix(in oklab, var(--color-foreground) 12%, transparent)",
          }}
        >
          <Logo className="size-8" compact />
          <div className="flex items-center gap-2">
            <ThemeToggle size="sm" />
            <button
              onClick={() => setOpen((v) => !v)}
              className="rounded-xl p-2 transition-colors"
              style={{
                border: "1px solid var(--color-border)",
                background: "color-mix(in oklab, var(--color-muted) 55%, transparent)",
                color: "var(--color-foreground)",
              }}
              aria-label="Menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="relative flex-1 p-4 pb-24 md:p-8 md:pb-8">
          <div className="app-ambient" />
          {/* Dot pattern */}
          <div
            className="pointer-events-none fixed inset-0 z-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, color-mix(in oklab, var(--color-primary) 5%, transparent) 1px, transparent 0)",
              backgroundSize: "24px 24px",
            }}
          />
          <div className="relative z-10 animate-fade-in">{children}</div>
        </main>

        {/* Mobile bottom navigation */}
        <nav
          className="fixed inset-x-0 bottom-0 z-30 flex pb-[env(safe-area-inset-bottom)] md:hidden"
          style={{
            background: "color-mix(in oklab, var(--color-background) 92%, transparent)",
            backdropFilter: "blur(20px) saturate(1.8)",
            borderTop: "1px solid var(--color-border)",
          }}
        >
          {bottomNav.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-all"
                style={
                  active
                    ? { color: "var(--color-primary)" }
                    : {
                        color:
                          "color-mix(in oklab, var(--color-muted-foreground) 78%, transparent)",
                      }
                }
              >
                <span
                  className="flex h-7 w-12 items-center justify-center rounded-full transition-all"
                  style={
                    active
                      ? {
                          background: `linear-gradient(135deg, ${accent.from}22, ${accent.to}18)`,
                          border: `1px solid ${accent.from}28`,
                        }
                      : {}
                  }
                >
                  <item.icon className="h-5 w-5" />
                </span>
                {item.label.split(" ")[0]}
                {/* Active dot indicator */}
                {active && (
                  <span
                    className="absolute bottom-1 w-5 h-0.5 rounded-full"
                    style={{
                      background: `linear-gradient(90deg, ${accent.from}, ${accent.to})`,
                    }}
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
