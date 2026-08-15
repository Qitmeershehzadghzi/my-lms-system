import { Banknote, ReceiptText, Users } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { feeApi } from "@/services/feeApi";

const fmt = (d) => {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "—";
  }
};

export default function ParentFeeStatus() {
  const { user } = useAuth();
  const firstChildId = user?.childrenIds?.[0] || user?.children?.[0]?.id;

  const { data, loading } = useFetch(
    () => (firstChildId ? feeApi.getChildStatus(firstChildId) : Promise.resolve({ data: [] })),
    [firstChildId]
  );

  if (loading) return <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}</div>;

  const collections = Array.isArray(data?.data) ? data.data : [];

  if (!firstChildId) {
    return (
      <div className="space-y-6">
        <PageHeader title="Fee Status" subtitle="Your child's fee payment history." />
        <Card className="p-0">
          <EmptyState
            title="No child linked yet"
            description="Contact the school office to link your child to this parent account."
            icon={<Users className="size-6" />}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Status"
        subtitle="Your child's fee payment history, kept transparent."
      />

      {collections.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            title="No payments recorded yet"
            description="Once the school records fee payments for your child, receipts will appear here."
            icon={<Banknote className="size-6" />}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {collections.map((col) => (
            <Card
              key={col.id || col._id}
              className="flex flex-col gap-3 p-5 transition-all duration-200 hover:border-primary/25 hover:shadow-lift sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-success to-teal text-white shadow-md shadow-success/25">
                  <ReceiptText className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">Receipt #{col.receiptNo}</p>
                  <p className="text-xs font-medium text-primary">{col.feeStructureId?.title || "Fee head"}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Date: {fmt(col.paymentDate)}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <p className="font-mono text-lg font-bold tabular-nums text-success">PKR {col.amountPaid}</p>
                <Badge variant={col.status === "paid" ? "success" : "secondary"} dot>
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
