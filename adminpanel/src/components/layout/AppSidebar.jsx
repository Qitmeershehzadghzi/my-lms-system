/** AppSidebar — premium dark sidebar for the Digitalize School System admin panel */
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import {
  Award,
  Banknote,
  BookMarked,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  DollarSign,
  GraduationCap,
  Layers2,
  LayoutDashboard,
  Megaphone,
  QrCode,
  Receipt,
  ReceiptText,
  School,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  UsersRound,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { INSTITUTE } from "@/utils/constants";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const NAV = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard, group: "Overview" },
  { title: "Financial Overview", url: "/reports/financial", icon: TrendingUp, group: "Overview", tag: "v2 Soon" },
  {
    title: "Institute Profile",
    url: "/institute-profile",
    icon: School,
    group: "Institute",
  },
  {
    title: "Manage Campuses",
    url: "/campuses",
    icon: Building2,
    group: "Institute",
    adminOnly: true,
  },
  {
    title: "Campus Overview",
    url: "/campus-overview",
    icon: Layers2,
    group: "Institute",
    adminOnly: true,
  },
  { title: "Manage Students", url: "/students", icon: GraduationCap, group: "Institute" },
  { title: "Manage Teachers", url: "/teachers", icon: Users, group: "Institute" },
  { title: "Manage Principals", url: "/principals", icon: ShieldCheck, group: "Institute" },
  { title: "Manage Parents", url: "/parents", icon: UsersRound, group: "Institute" },
  { title: "Manage Classes", url: "/classes", icon: School, group: "Institute" },
  { title: "Timetable", url: "/timetable", icon: CalendarDays, group: "Institute" },
  { title: "Scan Attendance", url: "/scan", icon: QrCode, group: "Attendance" },
  { title: "Attendance Reports", url: "/reports", icon: CalendarCheck, group: "Attendance" },
  { title: "Exam Schedule", url: "/exams", icon: ClipboardList, group: "Exams" },
  { title: "Results Overview", url: "/results", icon: Award, group: "Exams" },
  { title: "Merit List", url: "/merit", icon: Award, group: "Exams" },
  { title: "Monthly Challans", url: "/fees/challans", icon: ReceiptText, group: "Fees" },
  { title: "Fee Collection", url: "/fees/collection", icon: Banknote, group: "Fees" },
  { title: "Fee Structure", url: "/fees/structure", icon: Banknote, group: "Fees" },
  { title: "Due Reports", url: "/fees/due", icon: Banknote, group: "Fees" },
  { title: "Expense Ledger", url: "/expenses", icon: Receipt, group: "Accounts", tag: "v2 Soon" },
  { title: "Staff Payroll", url: "/staff/payroll", icon: DollarSign, group: "Accounts", tag: "v2 Soon" },
  { title: "Library Books", url: "/library/books", icon: BookMarked, group: "Library", tag: "v2 Soon" },
  { title: "Manage Content", url: "/content", icon: BookOpen, group: "Library" },
  { title: "Notices", url: "/notices", icon: Megaphone, group: "Library" },
  { title: "Staff Attendance", url: "/staff/attendance", icon: UsersRound, group: "Staff" },
  { title: "Staff Leave", url: "/staff/leave", icon: ClipboardList, group: "Staff" },
  { title: "Settings", url: "/settings", icon: Settings, group: "System" },
];

const GROUPS = [
  "Overview",
  "Institute",
  "Attendance",
  "Exams",
  "Fees",
  "Accounts",
  "Library",
  "Staff",
  "System",
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { pathname } = useLocation();
  const { admin, activeSchool } = useAuth();
  const userRole = (admin?.role || "").toLowerCase().replace(/\s+/g, "");
  const isPrincipal = userRole === "principal";

  const navFiltered = NAV.filter((item) => {
    if (isPrincipal) {
      if (item.url === "/campuses" || item.url === "/principals" || item.url === "/campus-overview")
        return false;
    }
    if (item.adminOnly && isPrincipal) return false;
    return true;
  });

  return (
    <Sidebar collapsible="icon" className="border-sidebar-border">
      {/* ── Header ─────────────────────────────────────────── */}
      <SidebarHeader
        className="px-3 py-4 space-y-3"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in oklab, var(--color-sidebar) 96%, var(--color-primary) 4%) 0%, var(--color-sidebar) 100%)",
          borderBottom: "1px solid var(--color-sidebar-border)",
        }}
      >
        <div className="flex items-center gap-2.5">
          <Logo className="size-9 shrink-0" compact={collapsed} />
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-sidebar-foreground truncate leading-tight">
                {activeSchool?.name || admin?.school?.name || admin?.schoolName || "School Admin"}
              </p>
              <p
                className="text-[10px] uppercase tracking-[0.1em] font-semibold mt-0.5"
                style={{ color: "var(--color-sidebar-primary)" }}
              >
                {admin?.campus?.name
                  ? `${admin.campus.name} · Campus ${admin.campus.campusNo || 1}`
                  : admin?.school?.code
                    ? `Code: ${admin.school.code}`
                    : INSTITUTE.tagline}
              </p>
            </div>
          )}
        </div>
      </SidebarHeader>

      {/* ── Nav ────────────────────────────────────────────── */}
      <SidebarContent
        style={{
          background:
            "linear-gradient(180deg, color-mix(in oklab, var(--color-sidebar) 97%, var(--color-primary-dark) 3%) 0%, var(--color-sidebar) 100%)",
        }}
      >
        {GROUPS.map((group) => {
          const items = navFiltered.filter((n) => n.group === group);
          if (!items.length) return null;
          return (
            <SidebarGroup key={group}>
              {!collapsed && (
                <SidebarGroupLabel
                  style={{
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "color-mix(in oklab, var(--color-sidebar-foreground) 55%, transparent)",
                    padding: "0.75rem 0.75rem 0.25rem",
                  }}
                >
                  {group}
                </SidebarGroupLabel>
              )}
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => {
                    const isActive = pathname.startsWith(item.url);
                    return (
                      <SidebarMenuItem key={item.url}>
                        <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
                          <Link
                            to={item.url}
                            className="group relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200"
                            style={
                              isActive
                                ? {
                                    background:
                                      "linear-gradient(135deg, color-mix(in oklab, var(--color-primary) 22%, transparent), color-mix(in oklab, var(--color-cyan) 14%, transparent))",
                                    color: "var(--color-sidebar-primary)",
                                    border:
                                      "1px solid color-mix(in oklab, var(--color-primary) 25%, transparent)",
                                    boxShadow: `0 2px 8px color-mix(in oklab, var(--color-primary) 20%, transparent), inset 0 1px 0 oklch(1 0 0 / 0.05)`,
                                  }
                                : {
                                    color:
                                      "color-mix(in oklab, var(--color-sidebar-foreground) 68%, transparent)",
                                    border: "1px solid transparent",
                                  }
                            }
                          >
                            {/* Active indicator pill */}
                            {isActive && (
                              <span
                                className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full"
                                style={{
                                  background:
                                    "linear-gradient(180deg, oklch(0.65 0.2 258), oklch(0.78 0.16 200))",
                                  boxShadow: "0 0 8px oklch(0.65 0.2 258 / 0.7)",
                                }}
                              />
                            )}
                            <item.icon
                              className="size-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
                              style={isActive ? { color: "var(--color-sidebar-primary)" } : {}}
                            />
                            {!collapsed && (
                              <div className="flex flex-1 items-center justify-between min-w-0">
                                <span className="truncate">{item.title}</span>
                                {item.tag && (
                                  <span className="ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-semibold tracking-wide uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30">
                                    {item.tag}
                                  </span>
                                )}
                              </div>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      {/* ── Footer ─────────────────────────────────────────── */}
      {!collapsed && (
        <SidebarFooter
          style={{
            background:
              "color-mix(in oklab, var(--color-sidebar) 94%, var(--color-primary-dark) 6%)",
            borderTop: "1px solid var(--color-sidebar-border)",
            padding: "0.75rem",
          }}
        >
          <div
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[11px]"
            style={{
              background: "color-mix(in oklab, var(--color-primary) 8%, transparent)",
              border: "1px solid color-mix(in oklab, var(--color-primary) 15%, transparent)",
              color: "color-mix(in oklab, var(--color-sidebar-foreground) 75%, transparent)",
            }}
          >
            <span className="relative flex size-2 shrink-0">
              <span
                className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60"
                style={{ backgroundColor: "oklch(0.72 0.16 155)" }}
              />
              <span
                className="relative inline-flex size-2 rounded-full"
                style={{ backgroundColor: "oklch(0.72 0.16 155)" }}
              />
            </span>
            <span className="truncate">
              {isPrincipal
                ? `Principal · ${admin?.campus?.name || "Campus Head"}`
                : "Digitalize School · v1.0 Active"}
            </span>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
