/** Footer — slim institute footer inside the dashboard shell. */
import { INSTITUTE } from "@/utils/constants";

export function Footer() {
  return (
    <footer className="border-t border-border px-4 py-4 text-xs text-muted-foreground lg:px-8">
      © {new Date().getFullYear()} {INSTITUTE.name} · {INSTITUTE.tagline} — Attendance &amp; Learning
      Portal
    </footer>
  );
}
