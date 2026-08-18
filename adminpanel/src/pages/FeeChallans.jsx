import { useState } from "react";
import { FileDown, Plus, CheckCircle, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { feeApi } from "@/services/feeApi";
import { classApi } from "@/services/classApi";

export function FeeChallans() {
  const [selectedClass, setSelectedClass] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("");

  const { data: classesData } = useFetch(() => classApi.getClasses(), []);
  const classesList = Array.isArray(classesData?.data)
    ? classesData.data
    : Array.isArray(classesData)
      ? classesData
      : [];

  const {
    data: challansData,
    loading,
    refetch,
  } = useFetch(
    () =>
      feeApi.getChallans({
        classId: selectedClass !== "all" ? selectedClass : undefined,
        status: selectedStatus !== "all" ? selectedStatus : undefined,
        month: selectedMonth || undefined,
      }),
    [selectedClass, selectedStatus, selectedMonth],
  );

  const rows = Array.isArray(challansData?.data)
    ? challansData.data
    : Array.isArray(challansData)
      ? challansData
      : [];

  // Generate Bulk Challans Modal state
  const [genModalOpen, setGenModalOpen] = useState(false);
  const [targetClassId, setTargetClassId] = useState("");
  const [genMonth, setGenMonth] = useState(() => {
    const d = new Date();
    return d.toLocaleString("default", { month: "long", year: "numeric" }); // e.g. "August 2026"
  });
  const [genDueDate, setGenDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().split("T")[0];
  });
  const [lateFee, setLateFee] = useState("200");
  const [busyGen, setBusyGen] = useState(false);

  // Pay Modal State
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [activeChallan, setActiveChallan] = useState(null);
  const [paidAmount, setPaidAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [payRemarks, setPayRemarks] = useState("");
  const [busyPay, setBusyPay] = useState(false);

  const handleGenerate = async () => {
    if (!targetClassId || !genMonth || !genDueDate) {
      toast.error("Please select a class, billing month, and due date");
      return;
    }
    setBusyGen(true);
    const res = await feeApi.generateBulkChallans({
      classId: targetClassId,
      month: genMonth,
      dueDate: genDueDate,
      lateFee: Number(lateFee) || 200,
    });
    setBusyGen(false);

    if (!res.success) {
      toast.error(res.message || "Failed to generate fee challans");
      return;
    }

    toast.success(res.message || "Monthly fee challans generated successfully");
    setGenModalOpen(false);
    void refetch();
  };

  const handlePay = async () => {
    if (!activeChallan || !paidAmount) {
      toast.error("Please enter the amount paid");
      return;
    }
    setBusyPay(true);
    const res = await feeApi.payChallan(activeChallan.id || activeChallan._id, {
      paidAmount: Number(paidAmount),
      paymentMethod,
      remarks: payRemarks,
    });
    setBusyPay(false);

    if (!res.success) {
      toast.error(res.message || "Failed to record payment");
      return;
    }

    toast.success(`Challan #${activeChallan.challanNo} payment recorded`);
    setPayModalOpen(false);
    setActiveChallan(null);
    void refetch();
  };

  const openPayModal = (challan) => {
    setActiveChallan(challan);
    const remaining = (challan.payableWithinDueDate || 0) - (challan.paidAmount || 0);
    setPaidAmount(remaining > 0 ? remaining : challan.payableWithinDueDate);
    setPaymentMethod("Cash");
    setPayRemarks("");
    setPayModalOpen(true);
  };

  const columns = [
    {
      key: "challanNo",
      header: "Challan #",
      cell: (r) => (
        <div>
          <span className="font-mono text-xs font-bold text-primary block">{r.challanNo}</span>
          <span className="text-[11px] text-muted-foreground">{r.month}</span>
        </div>
      ),
    },
    {
      key: "student",
      header: "Student",
      cell: (r) => (
        <div>
          <p className="font-medium text-sm leading-tight">{r.studentId?.name || "Student"}</p>
          <p className="font-mono text-xs text-muted-foreground">
            GR: {r.studentId?.grNumber || "N/A"}
          </p>
        </div>
      ),
    },
    {
      key: "class",
      header: "Class",
      cell: (r) => (
        <span className="text-xs font-medium">
          {r.classId?.name || "Class"} ({r.classId?.grade}-{r.classId?.section || "A"})
        </span>
      ),
    },
    {
      key: "feeAmount",
      header: "Current Fee",
      cell: (r) => (
        <span className="font-mono text-xs">
          PKR {Number(r.currentFeeAmount || 0).toLocaleString()}
        </span>
      ),
    },
    {
      key: "arrears",
      header: "Arrears",
      cell: (r) => (
        <span
          className={`font-mono text-xs font-semibold ${r.arrears > 0 ? "text-rose" : "text-muted-foreground"}`}
        >
          {r.arrears > 0 ? `+PKR ${Number(r.arrears).toLocaleString()}` : "—"}
        </span>
      ),
    },
    {
      key: "payableWithinDueDate",
      header: "Total Payable",
      cell: (r) => (
        <div>
          <span className="font-mono text-xs font-bold text-foreground block">
            PKR {Number(r.payableWithinDueDate || 0).toLocaleString()}
          </span>
          <span className="text-[10px] text-rose">
            After Due: PKR {Number(r.payableAfterDueDate || 0).toLocaleString()}
          </span>
        </div>
      ),
    },
    {
      key: "dueDate",
      header: "Due Date",
      cell: (r) => (
        <span className="text-xs font-medium text-muted-foreground">
          {new Date(r.dueDate).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => {
        const isPaid = r.status === "paid";
        const isPartial = r.status === "partial";
        return (
          <Badge variant={isPaid ? "default" : isPartial ? "secondary" : "destructive"}>
            {r.status?.toUpperCase()}
          </Badge>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      cell: (r) => {
        const pdfUrl = feeApi.getChallanPdfUrl(r.id || r._id);
        const isPaid = r.status === "paid";
        return (
          <div className="flex items-center gap-1.5">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition"
              title="Print 3-Part Bank Challan"
            >
              <FileDown className="size-3.5" /> 3-Part PDF
            </a>
            {!isPaid && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs"
                  onClick={() => openPayModal(r)}
                >
                  <CheckCircle className="size-3.5 mr-1 text-success" /> Pay
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled
                  className="h-7 px-2 text-xs text-muted-foreground opacity-60 cursor-not-allowed"
                  title="WhatsApp Fee Reminder is queued for Version 2.0"
                >
                  <MessageSquare className="size-3.5 mr-1" /> Remind
                  <span className="ml-1 text-[9px] opacity-75">(v2)</span>
                </Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  const handleBulkReminders = async () => {
    toast.info("WhatsApp Cloud API reminder engine is queued for Version 2.0 release.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monthly Fee Challans"
        subtitle="Generate Pakistani 3-part bank fee challans (Bank, School, Student copy) with arrears in bulk."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled
              className="opacity-70 cursor-not-allowed"
              title="WhatsApp Automated Broadcasting is scheduled for Version 2.0 (Cloud API)"
            >
              <MessageSquare className="size-4 mr-2 text-emerald-600" /> WhatsApp Reminders
              <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                v2 Soon
              </span>
            </Button>
            <Button onClick={() => setGenModalOpen(true)}>
              <Plus className="size-4 mr-2" /> Generate Bulk Challans
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-muted/20 p-3 rounded-xl border border-border">
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Filter by Class</Label>
          <select
            className="field field-select h-9 text-xs"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
          >
            <option value="all">All Classes</option>
            {classesList.map((c) => (
              <option key={c.id || c._id} value={c.id || c._id}>
                {c.name} ({c.grade}-{c.section || "A"})
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Billing Month</Label>
          <Input
            placeholder="e.g. August 2026"
            className="h-9 text-xs"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Payment Status</Label>
          <select
            className="field field-select h-9 text-xs"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id || r._id}
        searchPlaceholder="Search challans by number, student name, or GR..."
        emptyTitle="No fee challans found"
        emptyDescription="Click 'Generate Bulk Challans' to issue monthly vouchers for a class."
      />

      {/* Bulk Generate Modal */}
      <Modal
        open={genModalOpen}
        onOpenChange={setGenModalOpen}
        title="Generate Class Fee Challans"
        description="Creates individual 3-part bank vouchers for all active students in the selected class."
        footer={
          <Button
            disabled={!targetClassId || !genMonth || !genDueDate || busyGen}
            onClick={() => void handleGenerate()}
          >
            {busyGen ? "Generating..." : "Generate Challans"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Target Class *</Label>
            <select
              className="field field-select h-10 text-sm"
              value={targetClassId}
              onChange={(e) => setTargetClassId(e.target.value)}
            >
              <option value="">Select Class to Bill</option>
              {classesList.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>
                  {c.name} (Grade {c.grade}-{c.section || "A"})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Billing Month *</Label>
              <Input
                value={genMonth}
                onChange={(e) => setGenMonth(e.target.value)}
                placeholder="e.g. August 2026"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Due Date *</Label>
              <Input
                type="date"
                value={genDueDate}
                onChange={(e) => setGenDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Late Surcharge (PKR)</Label>
            <Input
              type="number"
              value={lateFee}
              onChange={(e) => setLateFee(e.target.value)}
              placeholder="200"
            />
            <p className="text-[11px] text-muted-foreground">
              Automatically added to the "Payable After Due Date" column on the 3-part bank challan.
            </p>
          </div>

          <div className="rounded-lg bg-muted/40 p-3 border border-border text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground">💡 Arrears & Fee Calculation:</p>
            <p>
              • Applicable monthly tuition & class fee structures will be assigned automatically.
            </p>
            <p>
              • Previous unpaid balances from prior months will be summed into the{" "}
              <strong>Arrears</strong> head.
            </p>
          </div>
        </div>
      </Modal>

      {/* Pay Challan Modal */}
      <Modal
        open={payModalOpen}
        onOpenChange={setPayModalOpen}
        title={`Receive Payment — ${activeChallan?.challanNo || ""}`}
        description={`Record fee settlement for ${activeChallan?.studentId?.name || "Student"} (${activeChallan?.month || ""}).`}
        footer={
          <Button disabled={!paidAmount || busyPay} onClick={() => void handlePay()}>
            {busyPay ? "Processing..." : "Record Payment"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Amount to Pay (PKR) *</Label>
              <Input
                type="number"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="3500"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Payment Mode</Label>
              <select
                className="field field-select h-10 text-sm"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                {["Cash", "Online", "Bank Transfer", "Cheque", "JazzCash", "EasyPaisa"].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Remarks / Reference (optional)</Label>
            <Input
              value={payRemarks}
              onChange={(e) => setPayRemarks(e.target.value)}
              placeholder="e.g. Deposited via Cash Counter"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
