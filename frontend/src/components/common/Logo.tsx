import { BookOpen } from "lucide-react";
import { INSTITUTE } from "@/utils/constants";

/** Brand mark used in the sidebar, navbar, and login page. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-full gradient-primary shadow-md ring-2 ring-gold/60">
        <BookOpen className="h-5 w-5 text-primary-foreground" strokeWidth={2.4} />
        <span className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-gold ring-2 ring-background" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display text-base font-semibold text-foreground">{INSTITUTE.name}</div>
          <div className="text-[10px] uppercase tracking-widest text-gold">{INSTITUTE.tagline}</div>
        </div>
      )}
    </div>
  );
}
