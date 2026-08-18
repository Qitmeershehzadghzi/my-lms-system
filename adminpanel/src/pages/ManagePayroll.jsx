import { useState } from "react";
import { Plus, CheckCircle, DollarSign, Settings2, AlertTriangle } from "lucide-react";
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
import { payrollApi } from "@/services/payrollApi";
import { staffApi } from "@/services/staffApi";

export function ManagePayroll() {
  const [activeTab, setActiveTab] = useState("payroll"); // "payroll" | "structures"
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return d.toLocaleString("default", { month: "long", year: "numeric" }); // e.g. "August 2026"
  });
  const [selectedStatus, setSelectedStatus] = useState("all");

  const {
    data: payrollData,
    loading: payrollLoading,
    refetch: refetchPayroll,
  } = useFetch(
    () =>
      payrollApi.getPayroll({
        month: selectedMonth || undefined,
        status: selectedStatus !== "all" ? selectedStatus : undefined,
      }),
    [selectedMonth, selectedStatus],
  );

  const {
    data: structuresData,
    loading: structuresLoading,
    refetch: refetchStructures,
  } = useFetch(() => payrollApi.getSalaryStructures(), []);

  const { data: staffData } = useFetch(() => staffApi.getStaff(), []);
  const staffList = Array.isArray(staffData?.data)
    ? staffData.data
    : Array.isArray(staffData)
      ? staffData
      : [];

  const payrollRows = Array.isArray(payrollData?.data)
    ? payrollData.data
    : Array.isArray(payrollData)
      ? payrollData
      : [];
  const structureRows = Array.isArray(structuresData?.data)
    ? structuresData.data
    : Array.isArray(structuresData)
      ? structuresData
      : [];

  // KPI Calculations
  const totalNet = payrollRows.reduce((sum, r) => sum + (r.netSalary || 0), 0);
  const totalPaid = payrollRows
    .filter((r) => r.status === "paid")
    .reduce((sum, r) => sum + (r.netSalary || 0), 0);
  const totalPending = payrollRows
    .filter((r) => r.status === "pending")
    .reduce((sum, r) => sum + (r.netSalary || 0), 0);

  // Generate Payroll Modal State
  const [genModalOpen, setGenModalOpen] = useState(false);
  const [genMonth, setGenMonth] = useState(selectedMonth);
  const [workingDays, setWorkingDays] = useState("30");
  const [busyGen, setBusyGen] = useState(false);

  // Pay Modal State
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [activePayroll, setActivePayroll] = useState(null);
  const [payMethod, setPayMethod] = useState("Bank Transfer");
  const [transRef, setTransRef] = useState("");
  const [payRemarks, setPayRemarks] = useState("");
  const [busyPay, setBusyPay] = useState(false);

  // Structure Modal State
  const [structModalOpen, setStructModalOpen] = useState(false);
  const [structStaffId, setStructStaffId] = useState("");
  const [structBase, setStructBase] = useState("35000");
  const [structAllowance, setStructAllowance] = useState("2000");
  const [structBankName, setStructBankName] = useState("");
  const [structAccountNo, setStructAccountNo] = useState("");
  const [busyStruct, setBusyStruct] = useState(false);

  const handleGenerate = async () => {
    if (!genMonth) {
      toast.error("Please enter a billing month");
      return;
    }
    setBusyGen(true);
    const res = await payrollApi.generateMonthlyPayroll({
      month: genMonth,
      workingDays: Number(workingDays) || 30,
    });
    setBusyGen(false);

    if (!res.success) {
      toast.error(res.message || "Failed to generate payroll");
      return;
    }

    toast.success(res.message || "Monthly payroll generated successfully");
    setGenModalOpen(false);
    setSelectedMonth(genMonth);
    void refetchPayroll();
  };

  const handlePay = async () => {
    if (!activePayroll) return;
    setBusyPay(true);
    const res = await payrollApi.paySalary(activePayroll.id || activePayroll._id, {
      paymentMethod: payMethod,
      transactionRef: transRef,
      remarks: payRemarks,
    });
    setBusyPay(false);

    if (!res.success) {
      toast.error(res.message || "Failed to mark salary as paid");
      return;
    }

    toast.success(`Salary for ${activePayroll.staffId?.name || "Staff"} marked as PAID`);
    setPayModalOpen(false);
    setActivePayroll(null);
    void refetchPayroll();
  };

  const handleSaveStructure = async () => {
    if (!structStaffId || !structBase) {
      toast.error("Staff member and base salary are required");
      return;
    }
    setBusyStruct(true);
    const res = await payrollApi.saveSalaryStructure({
      staffId: structStaffId,
      baseSalary: Number(structBase),
      allowances: structAllowance
        ? [{ title: "Conveyance Allowance", amount: Number(structAllowance) }]
        : [],
      deductions: [],
      bankDetails: {
        bankName: structBankName,
        accountNumber: structAccountNo,
      },
    });
    setBusyStruct(false);

    if (!res.success) {
      toast.error(res.message || "Failed to save salary structure");
      return;
    }

    toast.success("Salary structure saved");
    setStructModalOpen(false);
    void refetchStructures();
  };

  const openPayModal = (p) => {
    setActivePayroll(p);
    setPayMethod("Bank Transfer");
    setTransRef(`SAL-${Date.now().toString().slice(-6)}`);
    setPayRemarks("");
    setPayModalOpen(true);
  };

  const payrollColumns = [
    {
      key: "staff",
      header: "Staff Member",
      cell: (r) => (
        <div>
          <p className="font-semibold text-sm text-foreground">{r.staffId?.name || "Staff"}</p>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Badge variant="outline" className="text-[10px] px-1 py-0">
              {r.staffId?.role?.toUpperCase()}
            </Badge>
            <span>{r.staffId?.grNumber || ""}</span>
          </div>
        </div>
      ),
    },
    {
      key: "month",
      header: "Month",
      cell: (r) => <span className="font-medium text-xs text-foreground">{r.month}</span>,
    },
    {
      key: "baseSalary",
      header: "Base Pay",
      cell: (r) => (
        <span className="font-mono text-xs font-medium">
          PKR {Number(r.baseSalary).toLocaleString()}
        </span>
      ),
    },
    {
      key: "allowances",
      header: "Allowances",
      cell: (r) => (
        <span className="font-mono text-xs text-success">
          +{Number(r.totalAllowances || 0).toLocaleString()}
        </span>
      ),
    },
    {
      key: "attendance",
      header: "Attendance & Deductions",
      cell: (r) => (
        <div className="text-xs">
          <p className="text-muted-foreground text-[11px]">
            Present:{" "}
            <strong className="text-foreground">{r.attendanceSummary?.presentDays || 0}</strong> |
            Absent: <strong className="text-rose">{r.attendanceSummary?.absentDays || 0}</strong>
          </p>
          {r.leaveDeductions > 0 && (
            <p className="font-mono text-[11px] font-semibold text-rose">
              Absence Deduction: -PKR {Number(r.leaveDeductions).toLocaleString()}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "netSalary",
      header: "Net Payable",
      cell: (r) => (
        <span className="font-mono font-bold text-sm text-primary">
          PKR {Number(r.netSalary).toLocaleString()}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge variant={r.status === "paid" ? "default" : "secondary"}>
          {r.status?.toUpperCase()}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (r) =>
        r.status === "pending" ? (
          <Button size="sm" className="h-7 px-2 text-xs" onClick={() => openPayModal(r)}>
            <CheckCircle className="size-3 mr-1" /> Pay Salary
          </Button>
        ) : (
          <span className="text-xs text-success font-medium">
            Paid on {new Date(r.paymentDate).toLocaleDateString()}
          </span>
        ),
    },
  ];

  const structureColumns = [
    {
      key: "staff",
      header: "Staff Member",
      cell: (r) => (
        <div>
          <p className="font-semibold text-sm text-foreground">{r.staffId?.name || "Staff"}</p>
          <span className="text-xs text-muted-foreground">{r.staffId?.email}</span>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      cell: (r) => <Badge variant="outline">{r.staffId?.role?.toUpperCase()}</Badge>,
    },
    {
      key: "baseSalary",
      header: "Base Salary",
      cell: (r) => (
        <span className="font-mono font-bold text-sm text-foreground">
          PKR {Number(r.baseSalary).toLocaleString()}
        </span>
      ),
    },
    {
      key: "allowances",
      header: "Allowances",
      cell: (r) => (
        <div className="text-xs">
          {r.allowances?.map((a, i) => (
            <span key={i} className="block text-muted-foreground font-mono">
              {a.title}: +PKR {a.amount}
            </span>
          ))}
          {!r.allowances?.length && <span className="text-muted-foreground">—</span>}
        </div>
      ),
    },
    {
      key: "bank",
      header: "Bank Details",
      cell: (r) => (
        <span className="text-xs text-muted-foreground">
          {r.bankDetails?.bankName
            ? `${r.bankDetails.bankName} (${r.bankDetails.accountNumber})`
            : "Cash / Not Set"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Payroll & Compensation"
        subtitle="Automated salary calculation factoring in attendance records and unpaid leave deductions."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setStructModalOpen(true)}>
              <Settings2 className="size-4 mr-1.5" /> Setup Salary Structure
            </Button>
            <Button onClick={() => setGenModalOpen(true)}>
              <Plus className="size-4 mr-1.5" /> Generate Monthly Payroll
            </Button>
          </div>
        }
      />

      {/* Version 2.0 Staging Notice */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded-md font-bold uppercase tracking-wider text-[10px] bg-amber-500 text-black">
            Version 2.0
          </span>
          <span className="text-amber-800 dark:text-amber-300 font-medium">
            Automated Attendance-Driven Staff Payroll engine is queued for <strong>Version 2.0</strong> release. Complete structure & disbursement interface is live for staging preview.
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
                Total Net Payroll
              </p>
              <p className="text-2xl font-bold font-mono text-primary mt-1">
                PKR {Number(totalNet).toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-primary/10 rounded-xl text-primary">
              <DollarSign className="size-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Paid Amount
              </p>
              <p className="text-2xl font-bold font-mono text-success mt-1">
                PKR {Number(totalPaid).toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-success/10 rounded-xl text-success">
              <CheckCircle className="size-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Pending Liability
              </p>
              <p className="text-2xl font-bold font-mono text-amber mt-1">
                PKR {Number(totalPending).toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-amber/10 rounded-xl text-amber">
              <AlertTriangle className="size-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border gap-4">
        <button
          onClick={() => setActiveTab("payroll")}
          className={`pb-2.5 text-sm font-semibold transition border-b-2 ${
            activeTab === "payroll"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Monthly Payroll Vouchers ({payrollRows.length})
        </button>
        <button
          onClick={() => setActiveTab("structures")}
          className={`pb-2.5 text-sm font-semibold transition border-b-2 ${
            activeTab === "structures"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Staff Salary Structures ({structureRows.length})
        </button>
      </div>

      {activeTab === "payroll" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-muted/20 p-3 rounded-xl border border-border">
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
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>

          <DataTable
            columns={payrollColumns}
            rows={payrollRows}
            loading={payrollLoading}
            rowKey={(r) => r.id || r._id}
            searchPlaceholder="Search payroll by staff name, GR, or role..."
            emptyTitle="No payroll vouchers found"
            emptyDescription="Click 'Generate Monthly Payroll' to compute salaries for the selected month."
          />
        </div>
      ) : (
        <DataTable
          columns={structureColumns}
          rows={structureRows}
          loading={structuresLoading}
          rowKey={(r) => r.id || r._id}
          searchPlaceholder="Search salary structures by staff name..."
          emptyTitle="No salary structures configured"
          emptyDescription="Click 'Setup Salary Structure' to define base salaries and allowances."
        />
      )}

      {/* Generate Payroll Modal */}
      <Modal
        open={genModalOpen}
        onOpenChange={setGenModalOpen}
        title="Generate Monthly Staff Payroll"
        description="Calculates gross pay, checks StaffAttendance for absent days, and computes net pay."
        footer={
          <Button disabled={!genMonth || busyGen} onClick={() => void handleGenerate()}>
            {busyGen ? "Computing Payroll..." : "Generate Payroll"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Billing Month *</Label>
            <Input
              value={genMonth}
              onChange={(e) => setGenMonth(e.target.value)}
              placeholder="e.g. August 2026"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Total Working Days in Month</Label>
            <Input
              type="number"
              value={workingDays}
              onChange={(e) => setWorkingDays(e.target.value)}
              placeholder="30"
            />
            <p className="text-[11px] text-muted-foreground">
              Used to calculate the per-day deduction rate: (BaseSalary / WorkingDays) ×
              UnpaidAbsences.
            </p>
          </div>

          <div className="rounded-lg bg-muted/40 p-3 border border-border text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground">💡 Automated Attendance Inspection:</p>
            <p>
              • Scans the <strong>StaffAttendance</strong> records for the selected month.
            </p>
            <p>• Deducts daily wage for unexcused absent days automatically.</p>
          </div>
        </div>
      </Modal>

      {/* Pay Salary Modal */}
      <Modal
        open={payModalOpen}
        onOpenChange={setPayModalOpen}
        title={`Disburse Salary — ${activePayroll?.staffId?.name || ""}`}
        description={`Net payable: PKR ${Number(activePayroll?.netSalary || 0).toLocaleString()} for ${activePayroll?.month || ""}.`}
        footer={
          <Button disabled={busyPay} onClick={() => void handlePay()}>
            {busyPay ? "Processing..." : "Confirm Payment"}
          </Button>
        }
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label>Payment Method</Label>
            <select
              className="field field-select h-10 text-sm"
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
            >
              {["Bank Transfer", "Cash", "Cheque", "Online"].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label>Transaction / Cheque Reference (optional)</Label>
            <Input
              value={transRef}
              onChange={(e) => setTransRef(e.target.value)}
              placeholder="e.g. HBL-FT-928372"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Remarks (optional)</Label>
            <Input
              value={payRemarks}
              onChange={(e) => setPayRemarks(e.target.value)}
              placeholder="e.g. Transferred to salary account"
            />
          </div>
        </div>
      </Modal>

      {/* Setup Salary Structure Modal */}
      <Modal
        open={structModalOpen}
        onOpenChange={setStructModalOpen}
        title="Setup Staff Salary Structure"
        description="Configure baseline pay, allowances, and bank accounts for teachers and campus staff."
        footer={
          <Button
            disabled={!structStaffId || !structBase || busyStruct}
            onClick={() => void handleSaveStructure()}
          >
            {busyStruct ? "Saving..." : "Save Structure"}
          </Button>
        }
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label>Select Staff Member *</Label>
            <select
              className="field field-select h-10 text-sm"
              value={structStaffId}
              onChange={(e) => setStructStaffId(e.target.value)}
            >
              <option value="">Choose Staff Member</option>
              {staffList.map((s) => (
                <option key={s.id || s._id} value={s.id || s._id}>
                  {s.name} ({s.role?.toUpperCase()}) — {s.grNumber || s.email}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Base Salary (PKR) *</Label>
              <Input
                type="number"
                value={structBase}
                onChange={(e) => setStructBase(e.target.value)}
                placeholder="35000"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Conveyance Allowance</Label>
              <Input
                type="number"
                value={structAllowance}
                onChange={(e) => setStructAllowance(e.target.value)}
                placeholder="2000"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Bank Name (optional)</Label>
              <Input
                value={structBankName}
                onChange={(e) => setStructBankName(e.target.value)}
                placeholder="e.g. Meezan Bank, HBL"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Account / IBAN (optional)</Label>
              <Input
                value={structAccountNo}
                onChange={(e) => setStructAccountNo(e.target.value)}
                placeholder="PK36MEZN000..."
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
