/** FeeCollection — mark payments and review per-student payment history. */
import { useState } from "react";
import { Banknote, ReceiptText } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { feeApi } from "@/services/feeApi";
import { formatDate, formatMoney } from "@/utils/formatters";
export function FeeCollection() {
  const [classId, setClassId] = useState("all");
  const [term, setTerm] = useState("all");
  const [status, setStatus] = useState("all");
  const { data: classes } = useFetch(() => classApi.getClasses(), []);
  const {
    data: rows,
    loading,
    refetch,
  } = useFetch(() => feeApi.getRecords({ classId, term, status }), [classId, term, status]);
  const [paying, setPaying] = useState(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const records = rows ?? [];
  const confirmPayment = async () => {
    if (!paying) return;
    const amt = Number(amount);
    if (Number.isNaN(amt) || amt <= 0) {
      toast.error("Enter a valid amount.");
      return;
    }
    const res = await feeApi.recordPayment(paying.id, amt, method);
    toast.success(res.message, { description: paying.studentName });
    setPaying(null);
    setAmount("");
    void refetch();
  };
  const columns = [
    {
      key: "studentName",
      header: "Student",
      sortable: true,
      cell: (row) => (
        <div>
          <p className="font-medium">{row.studentName}</p>
          <p className="text-xs text-muted-foreground">{row.rollNo}</p>
        </div>
      ),
    },
    { key: "className", header: "Class", sortable: true },
    { key: "term", header: "Term", sortable: true },
    {
      key: "total",
      header: "Total",
      sortable: true,
      value: (row) => row.total,
      cell: (row) => formatMoney(row.total),
    },
    {
      key: "paid",
      header: "Paid",
      sortable: true,
      value: (row) => row.paid,
      cell: (row) => <span className="text-success">{formatMoney(row.paid)}</span>,
    },
    {
      key: "balance",
      header: "Balance",
      sortable: true,
      value: (row) => row.balance,
      cell: (row) =>
        row.balance > 0 ? (
          <span className="text-destructive">{formatMoney(row.balance)}</span>
        ) : (
          <span>—</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      header: "",
      className: "w-28 text-right",
      cell: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setPaying(row);
            setAmount(String(row.balance));
          }}
          disabled={row.balance <= 0}
        >
          <Banknote className="size-3.5" /> Collect
        </Button>
      ),
    },
  ];
  return (
    <div>
      <PageHeader
        title="Fee Collection"
        subtitle="Record payments and inspect each student's payment history."
        actions={
          <div className="flex gap-2">
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Class" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All classes</SelectItem>
                {(classes ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={term} onValueChange={setTerm}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Term" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All terms</SelectItem>
                <SelectItem value="Term 1">Term 1</SelectItem>
                <SelectItem value="Term 2">Term 2</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All status</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
                <SelectItem value="due">Due</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />

      <DataTable
        columns={columns}
        rows={records}
        loading={loading}
        rowKey={(r) => r.id}
        pageSize={12}
        searchPlaceholder="Search by student name or roll number…"
        emptyTitle="No fee records found"
        emptyDescription="Adjust filters or record a payment."
      />

      <Modal
        open={!!paying}
        onOpenChange={(v) => !v && setPaying(null)}
        title="Collect payment"
        description={
          paying
            ? `${paying.studentName} · ${paying.term} · balance ${formatMoney(paying.balance)}`
            : undefined
        }
        footer={
          <Button onClick={confirmPayment} disabled={!amount || Number(amount) <= 0}>
            <ReceiptText className="size-4" /> Record payment
          </Button>
        }
      >
        <div className="space-y-4">
          {paying && paying.payments.length > 0 && (
            <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
              <p className="mb-1 font-medium uppercase tracking-wide text-muted-foreground">
                Payment history
              </p>
              <ul className="space-y-1">
                {paying.payments.map((p) => (
                  <li key={p.id} className="flex justify-between">
                    <span>
                      {formatDate(p.date)} · {p.method}
                    </span>
                    <span className="font-medium">{formatMoney(p.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="pay-amount">Amount</Label>
            <Input
              id="pay-amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="space-y-2">
            <Label>Method</Label>
            <Select value={method} onValueChange={(v) => setMethod(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="bank">Bank transfer</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
