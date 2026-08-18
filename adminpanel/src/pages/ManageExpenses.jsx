import { useState } from "react";
import { Receipt, Plus, Trash2, Edit3, Tag, FileText, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useFetch } from "@/hooks/useFetch";
import { expenseApi } from "@/services/expenseApi";

const CATEGORIES = [
  "Salaries",
  "Utilities",
  "Maintenance",
  "Stationery & Printing",
  "Rent",
  "Transport & Fuel",
  "Events & Functions",
  "Lab & IT",
  "Marketing",
  "Miscellaneous",
];

const METHODS = ["Cash", "Bank Transfer", "Cheque", "Online", "JazzCash", "EasyPaisa"];

export function ManageExpenses() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedMethod, setSelectedMethod] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const {
    data: expensesData,
    loading,
    refetch,
  } = useFetch(
    () =>
      expenseApi.getExpenses({
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        paymentMethod: selectedMethod !== "all" ? selectedMethod : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
    [selectedCategory, selectedMethod, startDate, endDate],
  );

  const { data: summaryData, refetch: refetchSummary } = useFetch(
    () =>
      expenseApi.getSummary({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
    [startDate, endDate],
  );

  const rows = Array.isArray(expensesData?.data)
    ? expensesData.data
    : Array.isArray(expensesData)
      ? expensesData
      : [];
  const summary = summaryData?.data || { totalExpense: 0, categories: [] };

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Utilities");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paidTo, setPaidTo] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);

  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setCategory("Utilities");
    setAmount("");
    setDate(new Date().toISOString().split("T")[0]);
    setPaymentMethod("Cash");
    setPaidTo("");
    setReferenceNo("");
    setReceiptUrl("");
    setRemarks("");
    setModalOpen(true);
  };

  const openEditModal = (exp) => {
    setEditingId(exp.id || exp._id);
    setTitle(exp.title || "");
    setCategory(exp.category || "Utilities");
    setAmount(exp.amount || "");
    setDate(exp.date ? new Date(exp.date).toISOString().split("T")[0] : "");
    setPaymentMethod(exp.paymentMethod || "Cash");
    setPaidTo(exp.paidTo || "");
    setReferenceNo(exp.referenceNo || "");
    setReceiptUrl(exp.receiptUrl || "");
    setRemarks(exp.remarks || "");
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title || !amount) {
      toast.error("Title and amount are required");
      return;
    }
    setBusy(true);
    const payload = {
      title,
      category,
      amount: Number(amount),
      date,
      paymentMethod,
      paidTo,
      referenceNo,
      receiptUrl,
      remarks,
    };

    let res;
    if (editingId) {
      res = await expenseApi.updateExpense(editingId, payload);
    } else {
      res = await expenseApi.createExpense(payload);
    }
    setBusy(false);

    if (!res.success) {
      toast.error(res.message || "Failed to save expense");
      return;
    }

    toast.success(editingId ? "Expense updated" : "Expense recorded successfully");
    setModalOpen(false);
    void refetch();
    void refetchSummary();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this expense record?")) return;
    const res = await expenseApi.deleteExpense(id);
    if (!res.success) {
      toast.error(res.message || "Could not delete expense");
      return;
    }
    toast.success("Expense deleted");
    void refetch();
    void refetchSummary();
  };

  const columns = [
    {
      key: "date",
      header: "Date",
      cell: (r) => (
        <div>
          <span className="font-medium text-xs text-foreground block">
            {new Date(r.date).toLocaleDateString()}
          </span>
          <span className="text-[10px] text-muted-foreground">{r.paymentMethod}</span>
        </div>
      ),
    },
    {
      key: "title",
      header: "Title / Description",
      cell: (r) => (
        <div>
          <p className="font-medium text-sm text-foreground">{r.title}</p>
          {r.paidTo && <p className="text-xs text-muted-foreground">Paid to: {r.paidTo}</p>}
          {r.referenceNo && (
            <p className="text-[11px] font-mono text-muted-foreground">Ref #: {r.referenceNo}</p>
          )}
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      cell: (r) => <Badge variant="secondary">{r.category}</Badge>,
    },
    {
      key: "amount",
      header: "Amount",
      cell: (r) => (
        <span className="font-mono font-bold text-sm text-rose">
          PKR {Number(r.amount).toLocaleString()}
        </span>
      ),
    },
    {
      key: "receipt",
      header: "Receipt",
      cell: (r) =>
        r.receiptUrl ? (
          <a
            href={r.receiptUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
          >
            <ExternalLink className="size-3" /> View Receipt
          </a>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "recordedBy",
      header: "Recorded By",
      cell: (r) => (
        <span className="text-xs text-muted-foreground">{r.recordedBy?.name || "Admin"}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (r) => (
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" className="size-7" onClick={() => openEditModal(r)}>
            <Edit3 className="size-3.5 text-muted-foreground" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-7 text-destructive"
            onClick={() => void handleDelete(r.id || r._id)}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expense Management"
        subtitle="Record and track school operational expenses (utilities, bills, maintenance, salaries)."
        actions={
          <Button onClick={openCreateModal}>
            <Plus className="size-4 mr-2" /> Record Expense
          </Button>
        }
      />

      {/* Version 2.0 Staging Notice */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded-md font-bold uppercase tracking-wider text-[10px] bg-amber-500 text-black">
            Version 2.0
          </span>
          <span className="text-amber-800 dark:text-amber-300 font-medium">
            Institutional Expense Ledger is queued for <strong>Version 2.0</strong> release. Complete recording and filtering interface is live for staging preview.
          </span>
        </div>
        <Badge variant="outline" className="border-amber-500/40 text-amber-600 dark:text-amber-400 shrink-0">
          Coming Soon
        </Badge>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Total Expenses
              </p>
              <p className="text-2xl font-bold font-mono text-rose mt-1">
                PKR {Number(summary.totalExpense || 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-rose/10 rounded-xl text-rose">
              <Receipt className="size-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Total Records
              </p>
              <p className="text-2xl font-bold font-mono text-foreground mt-1">
                {summary.count || rows.length}
              </p>
            </div>
            <div className="p-3 bg-primary/10 rounded-xl text-primary">
              <FileText className="size-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Highest Category
              </p>
              <p className="text-lg font-bold text-foreground mt-1 truncate max-w-[160px]">
                {summary.categories?.[0]?.category || "None"}
              </p>
              {summary.categories?.[0] && (
                <p className="text-xs text-muted-foreground font-mono">
                  PKR {Number(summary.categories[0].total).toLocaleString()} (
                  {summary.categories[0].percentage}%)
                </p>
              )}
            </div>
            <div className="p-3 bg-amber/10 rounded-xl text-amber">
              <Tag className="size-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-muted/20 p-3 rounded-xl border border-border">
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Filter by Category</Label>
          <select
            className="field field-select h-9 text-xs"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Payment Method</Label>
          <select
            className="field field-select h-9 text-xs"
            value={selectedMethod}
            onChange={(e) => setSelectedMethod(e.target.value)}
          >
            <option value="all">All Methods</option>
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">From Date</Label>
          <Input
            type="date"
            className="h-9 text-xs"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">To Date</Label>
          <Input
            type="date"
            className="h-9 text-xs"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id || r._id}
        searchPlaceholder="Search expenses by title, payee, or bill #..."
        emptyTitle="No expense records found"
        emptyDescription="Record institutional operational expenses to track outflows."
      />

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingId ? "Edit Expense Record" : "Record School Expense"}
        description="Log operational costs such as utility bills, staff payments, and maintenance."
        footer={
          <Button disabled={!title || !amount || busy} onClick={() => void handleSave()}>
            {busy ? "Saving..." : editingId ? "Update Expense" : "Save Expense"}
          </Button>
        }
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label>Expense Title / Description *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Electricity Bill (August), Exam Printing"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category *</Label>
              <select
                className="field field-select h-10 text-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label>Amount (PKR) *</Label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="15000"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Date *</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <Label>Payment Method</Label>
              <select
                className="field field-select h-10 text-sm"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Paid To / Vendor (optional)</Label>
              <Input
                value={paidTo}
                onChange={(e) => setPaidTo(e.target.value)}
                placeholder="e.g. K-Electric, Allied Stationery"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Reference / Bill # (optional)</Label>
              <Input
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="e.g. KE-928372"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Receipt URL / Attachment (optional)</Label>
            <Input
              value={receiptUrl}
              onChange={(e) => setReceiptUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div className="space-y-1.5">
            <Label>Remarks (optional)</Label>
            <Input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Additional notes..."
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
