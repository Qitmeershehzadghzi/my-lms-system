import { Banknote } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { feeApi } from "@/services/feeApi";

export default function ParentFeeStatus() {
  const { user } = useAuth();
  const firstChildId = user?.childrenIds?.[0] || user?.children?.[0]?.id;

  const { data, loading } = useFetch(
    () => (firstChildId ? feeApi.getChildStatus(firstChildId) : Promise.resolve({ data: [] })),
    [firstChildId]
  );

  if (loading) return <Loader />;

  const collections = Array.isArray(data?.data) ? data.data : [];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-2">
          <Banknote className="h-5 w-5 text-primary" />
          <h1 className="font-display text-xl font-semibold">Child Fee Payment History</h1>
        </div>
      </Card>

      {!firstChildId ? (
        <Card className="text-center py-8 text-muted-foreground">No child linked to parent account.</Card>
      ) : collections.length === 0 ? (
        <Card className="text-center py-8 text-muted-foreground">No fee collection receipts found for child.</Card>
      ) : (
        <div className="space-y-3">
          {collections.map((col) => (
            <Card key={col.id || col._id} className="flex items-center justify-between p-4">
              <div>
                <p className="font-semibold text-sm">Receipt #{col.receiptNo}</p>
                <p className="text-xs text-primary font-medium">{col.feeStructureId?.title || "Fee Head"}</p>
                <p className="text-xs text-muted-foreground">Date: {new Date(col.paymentDate).toLocaleDateString()}</p>
              </div>
              <div className="text-right space-y-1">
                <p className="font-bold text-emerald-600 font-mono">PKR {col.amountPaid}</p>
                <Badge variant={col.status === "paid" ? "success" : "secondary"}>
                  {col.status?.toUpperCase()}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
