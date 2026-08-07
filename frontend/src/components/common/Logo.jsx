import { GraduationCap } from "lucide-react";
import { INSTITUTE } from "@/utils/constants";
import { useAuth } from "@/context/AuthContext";

/** Brand mark used in the sidebar, navbar, and login page. */
export function Logo({ compact = false }) {
  const { user } = useAuth();
  const schoolName = user?.school?.name || user?.schoolName || INSTITUTE.name;
  const campusName = user?.campus?.name
    ? `${user.campus.name} (Campus ${user.campus.campusNo || 1})`
    : user?.school?.code
    ? `Code: ${user.school.code}`
    : INSTITUTE.tagline;

  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl gradient-primary shadow-md ring-2 ring-teal/50">
        <GraduationCap className="h-5 w-5 text-primary-foreground" strokeWidth={2.2} />
        <span className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-teal ring-2 ring-background" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display text-base font-semibold text-foreground truncate max-w-[180px]">
            {schoolName}
          </div>
          <div className="text-[10px] uppercase tracking-widest text-teal-foreground truncate max-w-[180px]">
            {campusName}
          </div>
        </div>
      )}
    </div>
  );
}
