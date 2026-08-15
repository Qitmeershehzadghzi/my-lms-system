import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";

/**
 * ThemeToggle — polished light/dark switch shown in the sidebar and mobile
 * topbar. Uses the global ThemeContext so every surface follows along.
 */
export function ThemeToggle({ className, size = "md" }) {
  const { theme, setTheme } = useTheme();
  const dark = theme === "dark";

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full border border-border bg-card p-1 shadow-sm transition-colors",
        size === "sm" ? "h-8 w-[70px]" : "h-9 w-[78px]",
        className,
      )}
    >
      {/* Sliding thumb */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1 bottom-1 rounded-full bg-primary-soft ring-1 ring-primary/20 transition-transform duration-300 ease-out",
          size === "sm" ? "left-1 h-6 w-6" : "left-1 h-7 w-7",
          dark && (size === "sm" ? "translate-x-[38px]" : "translate-x-[42px]"),
        )}
      />

      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-pressed={!dark}
        aria-label="Light theme"
        title="Light theme"
        className={cn(
          "relative z-10 flex flex-1 items-center justify-center rounded-full transition-colors",
          size === "sm" ? "py-1" : "py-1.5",
          !dark ? "text-amber-500" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Sun className={size === "sm" ? "size-3.5" : "size-4"} />
      </button>

      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-pressed={dark}
        aria-label="Dark theme"
        title="Dark theme"
        className={cn(
          "relative z-10 flex flex-1 items-center justify-center rounded-full transition-colors",
          size === "sm" ? "py-1" : "py-1.5",
          dark ? "text-sky-300" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Moon className={size === "sm" ? "size-3.5" : "size-4"} />
      </button>
    </div>
  );
}
