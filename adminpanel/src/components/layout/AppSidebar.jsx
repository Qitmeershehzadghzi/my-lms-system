/** AppSidebar — persistent collapsible navigation for the admin panel. */
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import {
  Award,
  Banknote,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  Layers2,
  LayoutDashboard,
  Megaphone,
  QrCode,
  School,
  Settings,
  ShieldCheck,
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
  { title: "Manage Campuses", url: "/campuses", icon: Building2, group: "Institute", adminOnly: true },
  { title: "Campus Overview", url: "/campus-overview", icon: Layers2, group: "Institute", adminOnly: true },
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
  { title: "Fee Structure", url: "/fees/structure", icon: Banknote, group: "Fees" },
  { title: "Fee Collection", url: "/fees/collection", icon: Banknote, group: "Fees" },
  { title: "Due Reports", url: "/fees/due", icon: Banknote, group: "Fees" },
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
  "Library",
  "Staff",
  "System",
];
export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { pathname } = useLocation();
  const { admin } = useAuth();
  // Role comes from the JWT (lowercase); tolerate legacy Title Case sessions.
  const isSuper =
    admin?.role?.toLowerCase().replace(/\s+/g, "") === "superadmin";

  // Super admin is platform-level: they only see platform actions, not the
  // day-to-day school modules.
  if (isSuper) {
    const PLATFORM_NAV = [
      {
        title: "Admin Approvals",
        url: "/approvals",
        icon: ShieldCheck,
        group: "Platform",
      },
      {
        title: "Manage Schools",
        url: "/schools",
        icon: School,
        group: "Platform",
      },
      {
        title: "Create School Workspace",
        url: "/register-school",
        icon: Building2,
        group: "Platform",
      },
    ];
    return (
      <Sidebar collapsible="icon" className="border-sidebar-border">
        <SidebarHeader className="border-b border-sidebar-border/60 px-3 py-4">
          <div className="flex items-center gap-2">
            <Logo className="size-9 shrink-0" />
            {!collapsed && (
              <div className="leading-tight">
                <p className="font-display text-lg font-semibold text-sidebar-foreground">
                  School Admin Panel
                </p>
                <p className="text-[10px] uppercase tracking-widest text-sidebar-primary">
                  Platform
                </p>
              </div>
            )}
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            {!collapsed && <SidebarGroupLabel>Platform</SidebarGroupLabel>}
            <SidebarGroupContent>
              <SidebarMenu>
                {PLATFORM_NAV.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname.startsWith(item.url)}
                      tooltip={item.title}
                    >
                      <Link to={item.url} className="flex items-center gap-2">
                        <item.icon className="size-4" />
                        {!collapsed && <span>{item.title}</span>}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border/60 p-3 text-[11px] text-sidebar-foreground/70">
          Super Admin · platform scope
        </SidebarFooter>
      </Sidebar>
    );
  }
  const userRole = (admin?.role || "").toLowerCase().replace(/\s+/g, "");
  const isPrincipal = userRole === "principal";

  const navFiltered = NAV.filter((item) => {
    if (isPrincipal) {
      if (item.url === "/campuses" || item.url === "/principals" || item.url === "/campus-overview") return false;
    }
    if (item.adminOnly && isPrincipal) return false;
    return true;
  });

  return (
    <Sidebar collapsible="icon" className="border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border/60 px-3 py-4">
        <div className="flex items-center gap-2">
          <Logo className="size-9 shrink-0" />
          {!collapsed && (
            <div className="leading-tight">
              <p className="font-display text-lg font-semibold text-sidebar-foreground">
                {admin?.school?.name || admin?.schoolName || "School Admin Panel"}
              </p>
              <p className="text-[10px] uppercase tracking-widest text-sidebar-primary">
                {admin?.campus?.name
                  ? `${admin.campus.name} (Campus ${admin.campus.campusNo || 1})`
                  : admin?.school?.code
                  ? `Code: ${admin.school.code}`
                  : INSTITUTE.tagline}
              </p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        {GROUPS.map((group) => {
          const itemsInGroup = navFiltered.filter((n) => n.group === group);
          if (!itemsInGroup.length) return null;

          return (
            <SidebarGroup key={group}>
              {!collapsed && <SidebarGroupLabel>{group}</SidebarGroupLabel>}
              <SidebarGroupContent>
                <SidebarMenu>
                  {itemsInGroup.map((item) => (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={pathname.startsWith(item.url)}
                        tooltip={item.title}
                      >
                        <Link to={item.url} className="flex items-center gap-2">
                          <item.icon className="size-4" />
                          {!collapsed && <span>{item.title}</span>}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      {!collapsed && (
        <SidebarFooter className="border-t border-sidebar-border/60 p-3 text-[11px] text-sidebar-foreground/70">
          {isPrincipal
            ? `Principal · ${admin?.campus?.name || "Campus Head"}`
            : "School Admin Panel · v1.0"}
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
