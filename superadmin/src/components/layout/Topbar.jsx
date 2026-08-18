/** Topbar — sidebar trigger, contextual date and admin profile menu. */
import { useNavigate } from "react-router-dom";
import { CalendarDays, LogOut, ShieldCheck, School, Settings } from "lucide-react";
import { toast } from "sonner";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { ROLES } from "@/utils/constants";
import { initials } from "@/utils/formatters";

/** Display label for a JWT role (lowercase) — falls back to Title Case. */
const roleLabel = (role) =>
  ROLES[role?.toLowerCase()]?.label ??
  (role
    ? role
        .split(/[\s_-]+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : "");
export function Topbar() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    await logout();
    toast.success("Signed out");
    navigate("/", { replace: true });
  };
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/80 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-card/70">
      <div className="flex items-center gap-3">
        <SidebarTrigger />
        <div className="hidden sm:block">
          <p className="text-sm font-semibold">
            {admin?.school?.name || admin?.schoolName || "Super Admin Portal"}
            {admin?.campus?.name ? (
              <span className="text-muted-foreground"> · {admin.campus.name}</span>
            ) : null}
          </p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3" />
            {today}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <ThemeToggle size="sm" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="gap-2.5 rounded-full p-1 pr-3 transition-colors hover:bg-accent"
            >
              <span className="flex size-9 items-center justify-center rounded-full gradient-brand text-xs font-bold text-white shadow-md shadow-primary/25">
                {initials(admin?.name ?? "Admin")}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-semibold">{admin?.name ?? "Admin"}</span>
                <span className="block text-xs text-muted-foreground">
                  {roleLabel(admin?.role)}
                  {admin?.campus?.name ? ` (${admin.campus.name})` : ""}
                </span>
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="truncate">{admin?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/schools")}>
              <School className="size-4 text-primary" /> Manage Schools
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/approvals")}>
              <ShieldCheck className="size-4 text-primary" /> Admin Approvals
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/settings")}>
              <Settings className="size-4 text-primary" /> Platform Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="size-4" /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
