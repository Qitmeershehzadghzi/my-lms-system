import { Users, GraduationCap, Mail, Phone } from "lucide-react";
import { Card } from "@/components/common/Card";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";

export default function ParentProfile() {
  const { user } = useAuth();
  const kids =
    user?.childrenIds?.length || (Array.isArray(user?.children) ? user.children.length : 0) || 1;

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" subtitle="Your parent account details." />

      <Card className="mx-auto w-full max-w-xl p-6">
        <div className="flex items-center gap-4 border-b border-border pb-5">
          <div className="relative">
            <span className="absolute inset-0 rounded-full bg-primary/15 blur-lg" />
            <div className="relative flex size-14 items-center justify-center rounded-full gradient-primary text-xl font-bold text-white shadow-md">
              {user?.name?.charAt(0) || "P"}
            </div>
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-semibold">{user?.name}</h1>
            <Badge variant="teal" className="mt-1">
              Parent account
            </Badge>
          </div>
        </div>

        <div className="mt-5 space-y-3 text-sm">
          <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Mail className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="truncate font-medium">{user?.email || "N/A"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-teal-soft text-teal">
              <Phone className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Phone</p>
              <p className="truncate font-medium">{user?.phone || "N/A"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-soft text-amber">
              <GraduationCap className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Linked children</p>
              <p className="font-medium">{kids}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-soft text-violet">
              <Users className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Account</p>
              <p className="font-medium capitalize">Active</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
