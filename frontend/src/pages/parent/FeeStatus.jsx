import { useState } from "react";
import { Banknote, ReceiptText, Users, FileDown } from "lucide-react";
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
    return new Date(d).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

export default function ParentFeeStatus() {
  const { user } = useAuth();
  const firstChildId = user?.childrenIds?.[0] || user?.children?.[0]?.id;
  const [activeTab, setActiveTab] = useState("challans"); // "challans" | "payments"

  const { data: challansData, loading: challansLoading } = useFetch(
    () =>
      firstChildId
        ? feeApi.getChallans({ studentId: firstChildId })
        : Promise.resolve({ data: [] }),
    [firstChildId],
  );

  const { data: paymentsData, loading: paymentsLoading } = useFetch(
    () => (firstChildId ? feeApi.getChildStatus(firstChildId) : Promise.resolve({ data: [] })),
    [firstChildId],
  );

  const loading = challansLoading || paymentsLoading;
  if (loading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    );

  const challans = Array.isArray(challansData?.data) ? challansData.data : [];
  const collections = Array.isArray(paymentsData?.data) ? paymentsData.data : [];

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
        title="Fee Status & Bank Challans"
        subtitle="Download monthly 3-part bank challans and view payment receipt history."
      />

      {/* Tabs */}
      <div className="flex border-b border-border gap-4">
        <button
          onClick={() => setActiveTab("challans")}
          className={`pb-2.5 text-sm font-semibold transition border-b-2 ${
            activeTab === "challans"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Monthly Fee Challans ({challans.length})
        </button>
        <button
          onClick={() => setActiveTab("payments")}
          className={`pb-2.5 text-sm font-semibold transition border-b-2 ${
            activeTab === "payments"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Payment Receipts ({collections.length})
        </button>
      </div>

      {activeTab === "challans" ? (
        challans.length === 0 ? (
          <Card className="p-0">
            <EmptyState
              title="No fee challans issued yet"
              description="When the school generates monthly fee vouchers, they will be available here for download."
              icon={<Banknote className="size-6" />}
            />
          </Card>
        ) : (
          <div className="space-y-3">
            {challans.map((c) => {
              const isPaid = c.status === "paid";
              const isPartial = c.status === "partial";
              const pdfUrl = feeApi.getChallanPdfUrl(c.id || c._id);
              return (
                <Card
                  key={c.id || c._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-5 gap-3 transition-all border border-border"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-base">{c.month}</p>
                      <Badge variant={isPaid ? "success" : isPartial ? "warning" : "danger"}>
                        {c.status?.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="font-mono text-xs text-muted-foreground">
                      Challan #: {c.challanNo}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Due Date: <strong className="text-foreground">{fmt(c.dueDate)}</strong>
                      {c.arrears > 0 && (
                        <span className="text-rose font-semibold ml-2">
                          Arrears: PKR {c.arrears}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 justify-between sm:justify-end">
                    <div className="text-right">
                      <span className="text-xs text-muted-foreground block">Payable Amount</span>
                      <span className="font-mono text-lg font-bold text-foreground">
                        PKR {Number(c.payableWithinDueDate).toLocaleString()}
                      </span>
                    </div>
                    <a
                      href={pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-sm"
                    >
                      <FileDown className="size-4" /> Download 3-Part Challan
                    </a>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : collections.length === 0 ? (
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
              className="flex flex-col gap-3 p-5 transition-all duration-200 hover:border-primary/25 sm:flex-row sm:items-center sm:justify-between border border-border"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-success to-teal text-white shadow-md shadow-success/25">
                  <ReceiptText className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">Receipt #{col.receiptNo}</p>
                  <p className="text-xs font-medium text-primary">
                    {col.feeStructureId?.title || "Monthly Fee"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Date: {fmt(col.paymentDate)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <p className="font-mono text-lg font-bold tabular-nums text-success">
                  PKR {col.amountPaid}
                </p>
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
