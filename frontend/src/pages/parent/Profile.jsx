import { User } from "lucide-react";
import { Card } from "@/components/common/Card";
import { useAuth } from "@/context/AuthContext";

export default function ParentProfile() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <Card className="max-w-xl mx-auto space-y-4">
        <div className="flex items-center gap-3 border-b pb-4">
          <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
            {user?.name?.charAt(0) || "P"}
          </div>
          <div>
            <h1 className="font-display text-xl font-semibold">{user?.name}</h1>
            <p className="text-xs text-muted-foreground">Parent Account</p>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <p><strong>Email:</strong> {user?.email || "N/A"}</p>
          <p><strong>Phone:</strong> {user?.phone || "N/A"}</p>
          <p><strong>Linked Children Count:</strong> {user?.childrenIds?.length || 1}</p>
        </div>
      </Card>
    </div>
  );
}
