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
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/common/Logo";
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
  { to: "/teacher/attendance", label: "My Attendance", icon: CalendarCheck },
  { to: "/teacher/lesson-plans", label: "Lesson Plans", icon: BookMarked },
  { to: "/teacher/notices", label: "Notices", icon: Megaphone },
  { to: "/teacher/messages", label: "Messages", icon: MessageSquare },
  { to: "/teacher/profile", label: "Profile", icon: UserIcon },
];

const PARENT_NAV = [
  { to: "/parent/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/parent/child-attendance", label: "Child Attendance", icon: CalendarCheck },
  { to: "/parent/child-results", label: "Child Results", icon: GraduationCap },
  { to: "/parent/fee-status", label: "Fee Status", icon: Wallet },
  { to: "/parent/notices", label: "Notices", icon: Megaphone },
  { to: "/parent/messages", label: "Messages", icon: MessageSquare },
  { to: "/parent/profile", label: "Profile", icon: UserIcon },
];

const NAVS = { student: STUDENT_NAV, teacher: TEACHER_NAV, parent: PARENT_NAV };

/**
 * Responsive shell used by all three portals.
 * - Desktop: fixed left sidebar.
 * - Mobile: top bar with slide-in drawer + bottom tab bar for the first 5 links.
 */
export function DashboardLayout({ children, role }) {
  const nav = NAVS[role] ?? [];
  const bottomNav = nav.slice(0, 5);
  const { user, signOut } = useAuth();
  const { unread } = useRealtime();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  const Sidebar = (
    <aside className="flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="border-b border-sidebar-border p-5">
        <Logo />
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {nav.map((item) => {
          const active = pathname === item.to;
          const isMessages = item.to.includes("/messages");
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
              {isMessages && unread > 0 && (
                <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                  {unread}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full gradient-primary text-sm font-semibold text-primary-foreground">
            {user ? initials(user.name) : "?"}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium">{user?.name}</div>
            <div className="truncate text-xs text-sidebar-foreground/70 capitalize">
              {role} {user?.campus?.name ? `· ${user.campus.name}` : ""}
            </div>
          </div>
        </div>
        <button
          onClick={signOut}
          className="flex w-full items-center gap-2 rounded-lg bg-sidebar-accent px-3 py-2 text-sm hover:bg-sidebar-accent/70"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-pattern">
      <div className="hidden md:block">{Sidebar}</div>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 shadow-xl">{Sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/90 px-4 py-3 backdrop-blur md:hidden">
          <Logo />
          <button
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg p-2 text-foreground hover:bg-muted"
            aria-label="Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8">{children}</main>

        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-card/95 backdrop-blur md:hidden">
          {bottomNav.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.label.split(" ")[0]}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
