import { useAuth } from "@/hooks/useAuth";
import { INSTITUTE } from "@/utils/constants";
export function Footer() {
  const { admin } = useAuth();
  const schoolName = admin?.school?.name || admin?.schoolName || "School Admin Panel";
  return (
    <footer className="border-t border-border px-4 py-4 text-xs text-muted-foreground lg:px-8">
      © {new Date().getFullYear()} {schoolName} · {INSTITUTE.tagline} — Attendance &amp; Learning
      Portal
    </footer>
  );
}
