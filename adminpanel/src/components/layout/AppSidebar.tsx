/** AppSidebar — persistent collapsible navigation for the admin panel. */
import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  CalendarCheck,
  GraduationCap,
  LayoutDashboard,
  QrCode,
  School,
  Settings,
  Users,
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
  { title: "Manage Classes", url: "/classes", icon: School, group: "Institute" },
  { title: "Manage Students", url: "/students", icon: GraduationCap, group: "Institute" },
  { title: "Manage Teachers", url: "/teachers", icon: Users, group: "Institute" },
  { title: "Scan Attendance", url: "/scan", icon: QrCode, group: "Attendance" },
  { title: "Attendance Reports", url: "/reports", icon: CalendarCheck, group: "Attendance" },
  { title: "Manage Content", url: "/content", icon: BookOpen, group: "Library" },
  { title: "Settings", url: "/settings", icon: Settings, group: "System" },
] as const;

const GROUPS = ["Overview", "Institute", "Attendance", "Library", "System"] as const;

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (r) => r.location.pathname });

  return (
    <Sidebar collapsible="icon" className="border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border/60 px-3 py-4">
        <div className="flex items-center gap-2">
          <Logo className="size-9 shrink-0" />
          {!collapsed && (
            <div className="leading-tight">
              <p className="font-display text-lg font-semibold text-sidebar-foreground">
                {INSTITUTE.name}
              </p>
              <p className="text-[10px] uppercase tracking-widest text-sidebar-primary">
                {INSTITUTE.tagline}
              </p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        {GROUPS.map((group) => (
          <SidebarGroup key={group}>
            {!collapsed && <SidebarGroupLabel>{group}</SidebarGroupLabel>}
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV.filter((n) => n.group === group).map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={pathname.startsWith(item.url)} tooltip={item.title}>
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
        ))}
      </SidebarContent>

      {!collapsed && (
        <SidebarFooter className="border-t border-sidebar-border/60 p-3 text-[11px] text-sidebar-foreground/70">
          Attendance &amp; Learning Portal · v1.0
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
