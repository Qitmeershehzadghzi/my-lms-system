import { useMemo, useState } from "react";
import { Wallet, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { Card, StatCard } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { Modal } from "@/components/common/Modal";
import { PageHeader } from "@/components/common/PageHeader";
import { ChildSwitcher } from "@/components/parent/ChildSwitcher";
import { useParentChild } from "@/hooks/useParentChild";
import { useFetch } from "@/hooks/useFetch";
import { forStudent, payFee, summarize } from "@/services/feeApi";
import { formatMoney, formatDate } from "@/utils/formatters";

const STATUS_VARIANT = { paid: "success", partial: "warning", due: "danger" };

/** Parent — child's fee status, payment history and mock online payment. */
export default function FeeStatus() {
  const { children, child, setChildId, loading: childrenLoading } = useParentChild();
  const {
    data: fees,
    loading,
    refetch,
  } = useFetch(
    () =>
      child ? forStudent(child.id) : Promise.resolve({ success: true, data: [], message: "" }),
    [child?.id],
  );
  const summary = useMemo(() => summarize(fees ?? []), [fees]);
  const [paying, setPaying] = useState(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);

  const doPay = async () => {
    if (!paying) return;
    const amt = Number(amount);
    if (!amt || amt <= 0) return toast.error("Enter a valid amount");
    setBusy(true);
    const res = await payFee(paying.id, amt, "Card");
    setBusy(false);
    if (res.success) {
      toast.success("Payment recorded");
      setPaying(null);
      setAmount("");
      refetch();
    }
  };

  if (childrenLoading || loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Status"
        subtitle={child ? `${child.name}'s fee account` : "Select a child"}
      />

      <ChildSwitcher children={children} childId={child?.id} setChildId={setChildId} />

      {child && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Total billed"
              value={formatMoney(summary.total)}
              accent="primary"
              icon={<Wallet className="h-5 w-5" />}
            />
            <StatCard
              label="Paid"
              value={formatMoney(summary.paid)}
              accent="success"
              icon={<CreditCard className="h-5 w-5" />}
            />
            <StatCard
              label="Amount due"
              value={formatMoney(summary.due)}
              accent="danger"
              icon={<Wallet className="h-5 w-5" />}
            />
          </div>

          <Card className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/60 text-left">
                    <th className="px-4 py-3 font-medium text-muted-foreground">Term</th>
                    <th className="px-4 py-3 font-medium text-muted-foreground">Amount</th>
                    <th className="px-4 py-3 font-medium text-muted-foreground">Paid</th>
                    <th className="px-4 py-3 font-medium text-muted-foreground">Due date</th>
                    <th className="px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(fees ?? []).map((f) => (
                    <tr key={f.id} className="border-b border-border/70 last:border-0">
                      <td className="px-4 py-3 font-medium">{f.term}</td>
                      <td className="px-4 py-3">{formatMoney(f.amount)}</td>
                      <td className="px-4 py-3">{formatMoney(f.paid)}</td>
                      <td className="px-4 py-3">{formatDate(f.dueDate)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_VARIANT[f.status] ?? "muted"} className="capitalize">
                          {f.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {f.status !== "paid" ? (
                          <button
                            onClick={() => {
                              setPaying(f);
                              setAmount(String(f.amount - f.paid));
                            }}
                            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                          >
                            Pay
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Payment history */}
            {(fees ?? []).some((f) => f.payments.length > 0) && (
              <div className="border-t border-border p-5">
                <h2 className="mb-3 font-display text-lg font-semibold">Payment history</h2>
                <div className="space-y-2">
                  {(fees ?? []).flatMap((f) =>
                    f.payments.map((p, i) => (
                      <div
                        key={`${f.id}-${i}`}
                        className="flex items-center justify-between rounded-lg bg-muted px-4 py-2 text-sm"
                      >
                        <span>
                          {f.term} · {formatDate(p.date)}
                        </span>
                        <span className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{p.method}</span>
                          <span className="font-semibold text-success">
                            {formatMoney(p.amount)}
                          </span>
                        </span>
                      </div>
                    )),
                  )}
                </div>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Pay modal */}
      <Modal
        open={!!paying}
        onClose={() => setPaying(null)}
        title={`Pay — ${paying?.term ?? ""}`}
        description={paying ? `Outstanding: ${formatMoney(paying.amount - paying.paid)}` : ""}
      >
        <label className="block text-sm">
          <div className="mb-1 font-medium">Amount (USD)</div>
          <input
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-lg border border-input bg-card px-3 py-2"
          />
        </label>
        <p className="mt-2 text-xs text-muted-foreground">Mock payment — no real charge is made.</p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={() => setPaying(null)}
            className="rounded-lg border border-input bg-card px-4 py-2 text-sm hover:bg-muted"
          >
            Cancel
          </button>
          <button
            onClick={doPay}
            disabled={busy}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {busy ? "Processing..." : "Pay now"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
