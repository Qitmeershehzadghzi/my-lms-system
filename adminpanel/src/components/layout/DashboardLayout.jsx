import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { Topbar } from "@/components/layout/Topbar";
import { Footer } from "@/components/layout/Footer";

export function DashboardLayout({ children }) {
  return (
    <SidebarProvider>
      {/* Full-height theme-aware background with ambient glow */}
      <div
        className="flex min-h-screen w-full"
        style={{
          background:
            "linear-gradient(160deg, color-mix(in oklab, var(--color-background) 97%, var(--color-primary) 3%) 0%, var(--color-background) 50%, color-mix(in oklab, var(--color-background) 96%, var(--color-primary-dark) 4%) 100%)",
        }}
      >
        <AppSidebar />

        <SidebarInset className="flex min-w-0 flex-1 flex-col bg-transparent">
          <Topbar />

          <main className="relative flex-1 px-4 py-6 lg:px-8">
            {/* Ambient background glow orbs */}
            <div className="app-ambient" />

            {/* Subtle dot pattern overlay */}
            <div
              className="pointer-events-none fixed inset-0 z-0"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, color-mix(in oklab, var(--color-primary) 5%, transparent) 1px, transparent 0)",
                backgroundSize: "24px 24px",
              }}
            />

            {/* Page content */}
            <div className="relative z-10 animate-fade-in">
              {children}
            </div>
          </main>

          <Footer />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
