/**
 * ============================================================================
 * ADMIN & PRINCIPAL FEE CHALLAN MANAGEMENT & REVENUE DASHBOARD
 * ============================================================================
 * 
 * Features:
 * 1. Live Revenue Cards (Total Generated, Collected Today, Pending Defaulters, Rate %).
 * 2. 1-Click Bulk Generator (Supports "All Students" or "Selected Class" with flat amount e.g. Rs 5,000).
 * 3. Verification Queue Tab (1-Click Approve / Reject for Raast & Bank Transfer slips).
 * 4. School Bank & Raast Settings Tab (IBAN, Raast ID, JazzCash/Easypaisa setup).
 * 5. Defaulters List & 1-Click Automated WhatsApp Reminders.
 * 6. Manual Cash Counter payment recording & Printable 3-Part Challans.
 */

import { useState, useEffect } from "react";
import {
  FileDown,
  Plus,
  CheckCircle,
  MessageSquare,
  Building2,
  Check,
  X,
  Loader2,
  TrendingUp,
  AlertTriangle,
  Banknote,
  Eye,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useFetch } from "@/hooks/useFetch";
import { feeApi } from "@/services/feeApi";
import { classApi } from "@/services/classApi";

export function FeeChallans() {
  const [selectedClass, setSelectedClass] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [activeTab, setActiveTab] = useState("all"); // "all" | "unpaid" | "under_verification" | "paid" | "defaulters" | "settings"

  // 1. Fetch Classes for filters
  const { data: classesData } = useFetch(() => classApi.getClasses(), []);
  const classesList = Array.isArray(classesData?.data)
    ? classesData.data
    : Array.isArray(classesData)
      ? classesData
      : [];

  // 2. Fetch Live Analytics
  const { data: analyticsData, refetch: refetchAnalytics } = useFetch(
    () => feeApi.getAnalytics({ month: selectedMonth !== "all" ? selectedMonth : undefined }),
    [selectedMonth]
  );
  const stats = analyticsData?.data || {};

  // 3. Fetch Challans (Only when on a challans tab)
  const isChallanTab = activeTab !== "settings" && activeTab !== "defaulters";
  const {
    data: challansData,
    loading: challansLoading,
    refetch,
  } = useFetch(
    () =>
      isChallanTab
        ? feeApi.getChallans({
            classId: selectedClass !== "all" ? selectedClass : undefined,
            status: activeTab === "all" ? (selectedStatus !== "all" ? selectedStatus : undefined) : activeTab,
            month: selectedMonth || undefined,
          })
        : Promise.resolve({ data: [] }),
    [selectedClass, selectedStatus, selectedMonth, activeTab, isChallanTab]
  );

  const rows = Array.isArray(challansData?.data)
    ? challansData.data
    : Array.isArray(challansData)
      ? challansData
      : [];

  // 4. Fetch Bank Details
  const { data: bankData, loading: bankLoading, refetch: refetchBank } = useFetch(
    () => feeApi.getBankDetails(),
    []
  );

  // 5. Fetch Defaulters (Only when on defaulters tab)
  const isDefaultersTab = activeTab === "defaulters";
  const { data: defaultersData, loading: defaultersLoading } = useFetch(
    () => (isDefaultersTab ? feeApi.getDefaulters({ month: selectedMonth || undefined }) : Promise.resolve({ data: [] })),
    [selectedMonth, isDefaultersTab]
  );
  const defaultersList = Array.isArray(defaultersData?.data) ? defaultersData.data : [];
  const loading = isDefaultersTab ? defaultersLoading : challansLoading;

  // Generate Bulk Challans Modal state
  const [genModalOpen, setGenModalOpen] = useState(false);
  const [genTarget, setGenTarget] = useState("all"); // "all" | "class"
  const [targetClassId, setTargetClassId] = useState("");
  const [flatFeeAmount, setFlatFeeAmount] = useState("5000");
  const [genMonth, setGenMonth] = useState(() => {
    const d = new Date();
    return d.toLocaleString("default", { month: "long", year: "numeric" });
  });
  const [genDueDate, setGenDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().split("T")[0];
  });
  const [lateFee, setLateFee] = useState("200");
  const [busyGen, setBusyGen] = useState(false);

  // Manual Counter Pay Modal State
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [activeChallan, setActiveChallan] = useState(null);
  const [paidAmount, setPaidAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [payRemarks, setPayRemarks] = useState("");
  const [busyPay, setBusyPay] = useState(false);

  // Proof Verification Modal State
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyingChallan, setVerifyingChallan] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyVerify, setBusyVerify] = useState(false);

  // Bank Settings State
  const [bankForm, setBankForm] = useState({
    bankName: "",
    accountTitle: "",
    accountNumber: "",
    iban: "",
    raastId: "",
    jazzcashNumber: "",
    easypaisaNumber: "",
    instructions: "",
  });
  const [savingBank, setSavingBank] = useState(false);

  // WhatsApp Reminder Busy State
  const [busyReminder, setBusyReminder] = useState(false);

  // Load bank details into state when data arrives
  useEffect(() => {
    const details = bankData?.data || bankData;
    if (details && typeof details === "object" && Object.keys(details).length > 0) {
      setBankForm({
        bankName: details.bankName || "",
        accountTitle: details.accountTitle || "",
        accountNumber: details.accountNumber || "",
        iban: details.iban || "",
        raastId: details.raastId || "",
        jazzcashNumber: details.jazzcashNumber || "",
        easypaisaNumber: details.easypaisaNumber || "",
        instructions: details.instructions || "",
      });
    }
  }, [bankData]);

  const handleGenerate = async () => {
    if (genTarget === "class" && !targetClassId) {
      toast.error("Please select a target class");
      return;
    }
    if (!genMonth || !genDueDate) {
      toast.error("Please provide billing month and due date");
      return;
    }

    setBusyGen(true);
    const res = await feeApi.generateBulkChallans({
      target: genTarget,
      classId: genTarget === "class" ? targetClassId : undefined,
      flatAmount: Number(flatFeeAmount) || 5000,
      month: genMonth,
      dueDate: genDueDate,
      lateFee: Number(lateFee) || 200,
    });
    setBusyGen(false);

    if (!res.success) {
      toast.error(res.message || "Failed to generate fee challans");
      return;
    }

    toast.success(res.message || "Monthly fee challans generated successfully!");
    setGenModalOpen(false);
    void refetch();
    void refetchAnalytics();
  };

  const handleManualPay = async () => {
    if (!activeChallan || !paidAmount) {
      toast.error("Please enter the paid amount");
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
      toast.error(res.message || "Payment recording failed");
      return;
    }

    toast.success(`Challan #${activeChallan.challanNo} marked as ${res.data?.status?.toUpperCase()}`);
    setPayModalOpen(false);
    setActiveChallan(null);
    void refetch();
    void refetchAnalytics();
  };

  const handleApproveProof = async (challan) => {
    setBusyVerify(true);
    const res = await feeApi.approveProof(challan.id || challan._id);
    setBusyVerify(false);

    if (res.success) {
      toast.success(res.message || "Payment proof approved!");
      setVerifyModalOpen(false);
      setVerifyingChallan(null);
      void refetch();
      void refetchAnalytics();
    } else {
      toast.error(res.message || "Approval failed");
    }
  };

  const handleRejectProof = async (challan) => {
    setBusyVerify(true);
    const res = await feeApi.rejectProof(challan.id || challan._id, { reason: rejectReason });
    setBusyVerify(false);

    if (res.success) {
      toast.success("Payment proof rejected");
      setVerifyModalOpen(false);
      setVerifyingChallan(null);
      setRejectReason("");
      void refetch();
      void refetchAnalytics();
    } else {
      toast.error(res.message || "Rejection failed");
    }
  };

  const handleSaveBankSettings = async (e) => {
    e.preventDefault();
    setSavingBank(true);
    const res = await feeApi.updateBankDetails(bankForm);
    setSavingBank(false);

    if (res.success) {
      toast.success("School Bank & Raast payment settings saved!");
      void refetchBank();
    } else {
      toast.error(res.message || "Failed to save bank settings");
    }
  };

  const handleSendWhatsAppReminders = async (singleId = null) => {
    setBusyReminder(true);
    try {
      if (singleId) {
        const res = await feeApi.sendSingleReminder(singleId);
        if (res.success) toast.success(res.message || "WhatsApp reminder sent!");
        else toast.error(res.message || "Failed to send reminder");
      } else {
        const res = await feeApi.sendReminders({
          classId: selectedClass !== "all" ? selectedClass : undefined,
          month: selectedMonth || undefined,
        });
        if (res.success) toast.success(res.message || "WhatsApp fee reminders dispatched!");
        else toast.error(res.message || "Reminder dispatch failed");
      }
    } catch (err) {
      toast.error(err.message || "Error sending reminders");
    } finally {
      setBusyReminder(false);
    }
  };

  const columns = [
    {
      key: "challanNo",
      header: "Challan #",
      cell: (row) => (
        <span className="font-mono text-xs font-bold text-primary">
          {row.challanNo}
        </span>
      ),
    },
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <div>
          <div className="font-semibold text-xs text-foreground">{row.studentId?.name || "Student"}</div>
          <div className="font-mono text-[10px] text-muted-foreground">GR: {row.studentId?.grNumber || "N/A"}</div>
        </div>
      ),
    },
    {
      key: "class",
      header: "Class",
      cell: (row) => (
        <span className="text-xs font-medium">
          {row.classId ? `${row.classId.name} (${row.classId.grade}-${row.classId.section || "A"})` : "—"}
        </span>
      ),
    },
    {
      key: "month",
      header: "Month",
      cell: (row) => <span className="text-xs font-semibold">{row.month}</span>,
    },
    {
      key: "payable",
      header: "Payable",
      cell: (row) => (
        <span className="font-mono text-xs font-bold text-foreground">
          PKR {Number(row.payableWithinDueDate).toLocaleString()}
        </span>
      ),
    },
    {
      key: "paid",
      header: "Paid",
      cell: (row) => (
        <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          PKR {Number(row.paidAmount || 0).toLocaleString()}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => {
        const s = row.status;
        if (s === "paid") return <Badge variant="success">PAID</Badge>;
        if (s === "under_verification") return <Badge variant="warning" className="bg-amber-500/10 text-amber-500 border-amber-500/20">UNDER VERIFICATION</Badge>;
        if (s === "partial") return <Badge variant="warning">PARTIAL</Badge>;
        return <Badge variant="danger">UNPAID</Badge>;
      },
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) => {
        const isPaid = row.status === "paid";
        const isUnderVerification = row.status === "under_verification";
        const pdfUrl = feeApi.getChallanPdfUrl(row.id || row._id);

        return (
          <div className="flex items-center gap-1.5 justify-end">
            {/* 3-Part PDF Download */}
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              title="Download 3-Part Bank Challan"
              className="p-1.5 rounded-lg border border-border bg-card text-foreground hover:bg-muted transition"
            >
              <FileDown className="size-3.5 text-primary" />
            </a>

            {/* Verification Queue Action */}
            {isUnderVerification && (
              <button
                onClick={() => {
                  setVerifyingChallan(row);
                  setVerifyModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-amber-500 text-white hover:bg-amber-600 transition"
              >
                <Eye className="size-3" />
                <span>Verify Proof</span>
              </button>
            )}

            {/* Manual Payment Action */}
            {!isPaid && !isUnderVerification && (
              <button
                onClick={() => {
                  setActiveChallan(row);
                  setPaidAmount(String((row.payableWithinDueDate || 0) - (row.paidAmount || 0)));
                  setPayModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition"
              >
                <Check className="size-3" />
                <span>Collect Cash</span>
              </button>
            )}

            {/* Single WhatsApp Reminder */}
            {!isPaid && (
              <button
                onClick={() => handleSendWhatsAppReminders(row.id || row._id)}
                disabled={busyReminder}
                title="Send WhatsApp Reminder"
                className="p-1.5 rounded-lg border border-border bg-card text-emerald-600 hover:bg-emerald-500/10 transition"
              >
                <MessageSquare className="size-3.5" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Management & Revenue Collection"
        subtitle="1-Click bulk monthly fee generator, Raast/Bank verification queue, and automated payment reminders."
        actions={
          <div className="flex items-center gap-2">
            {/* WhatsApp Defaulters Reminder Button */}
            <Button
              variant="outline"
              size="sm"
              disabled={busyReminder}
              onClick={() => handleSendWhatsAppReminders()}
              className="border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10 gap-1.5 font-semibold text-xs"
            >
              {busyReminder ? <Loader2 className="size-3.5 animate-spin" /> : <MessageSquare className="size-3.5" />}
              <span>WhatsApp Reminders</span>
            </Button>

            {/* 1-Click Fee Generator */}
            <Button
              size="sm"
              onClick={() => setGenModalOpen(true)}
              className="gap-1.5 font-bold text-xs"
            >
              <Plus className="size-3.5" />
              <span>Generate Monthly Fees</span>
            </Button>
          </div>
        }
      />

      {/* Live Revenue Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-card border border-border">
          <span className="text-xs font-semibold text-muted-foreground block">Total Revenue Generated</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-mono text-xl font-extrabold text-foreground">
              PKR {Number(stats.totalGenerated || 0).toLocaleString()}
            </span>
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Banknote className="size-5" />
            </div>
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            {stats.totalChallans || 0} Total Issued Vouchers
          </span>
        </Card>

        <Card className="p-4 bg-card border border-border">
          <span className="text-xs font-semibold text-muted-foreground block">Total Collected</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-mono text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
              PKR {Number(stats.totalCollected || 0).toLocaleString()}
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <CheckCircle className="size-5" />
            </div>
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">
            {stats.collectionRate || 0}% Recovery Rate
          </span>
        </Card>

        <Card className="p-4 bg-card border border-border">
          <span className="text-xs font-semibold text-muted-foreground block">Collected Today</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-mono text-xl font-extrabold text-primary">
              PKR {Number(stats.collectedToday || 0).toLocaleString()}
            </span>
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <TrendingUp className="size-5" />
            </div>
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Live Today's Counter & Online</span>
        </Card>

        <Card className="p-4 bg-card border border-border">
          <span className="text-xs font-semibold text-muted-foreground block">Pending Dues / Defaulters</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-mono text-xl font-extrabold text-rose-500">
              PKR {Number(stats.pendingAmount || 0).toLocaleString()}
            </span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
              <AlertTriangle className="size-5" />
            </div>
          </div>
          <span className="text-[11px] text-rose-500 font-semibold mt-1 block">
            {stats.counts?.unpaid || 0} Unpaid Students
          </span>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap border-b border-border gap-2 sm:gap-4 text-xs font-semibold">
        {[
          { id: "all", label: `All Challans (${rows.length})` },
          { id: "unpaid", label: "Unpaid / Due" },
          { id: "under_verification", label: `Under Verification (${stats.counts?.underVerification || 0})` },
          { id: "paid", label: "Paid History" },
          { id: "defaulters", label: `Defaulters (${defaultersList.length})` },
          { id: "settings", label: "School Bank & Raast Setup", icon: Settings },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 px-1.5 transition border-b-2 flex items-center gap-1.5 ${
              activeTab === tab.id
                ? "border-primary text-primary font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.icon && <tab.icon className="size-3.5" />}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB CONTENT: CHALLANS & QUEUE */}
      {activeTab !== "settings" && activeTab !== "defaulters" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-wrap items-center gap-3 p-3 bg-muted/40 rounded-xl border border-border text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">Class:</span>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-border bg-background text-foreground text-xs"
              >
                <option value="all">All Classes</option>
                {classesList.map((c) => (
                  <option key={c.id || c._id} value={c.id || c._id}>
                    {c.name} ({c.grade}-{c.section || "A"})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">Billing Month:</span>
              <input
                type="text"
                placeholder="e.g. September 2026"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-border bg-background text-foreground text-xs w-44"
              />
            </div>
          </div>

          {/* Challans Table */}
          <DataTable
            columns={columns}
            rows={rows}
            loading={loading}
            emptyTitle="No fee challans found"
            emptyDescription="No fee challans match your selected filters."
          />
        </div>
      )}

      {/* TAB CONTENT: DEFAULTERS LIST */}
      {activeTab === "defaulters" && (
        <div className="space-y-4">
          <DataTable
            columns={[
              {
                key: "student",
                header: "Student Name",
                cell: (row) => (
                  <div>
                    <div className="font-bold text-xs">{row.student?.name}</div>
                    <div className="font-mono text-[10px] text-muted-foreground">GR: {row.student?.grNumber}</div>
                  </div>
                ),
              },
              {
                key: "class",
                header: "Class",
                cell: (row) => (
                  <span className="text-xs">{row.class ? `${row.class.name} (${row.class.grade}-${row.class.section || "A"})` : "—"}</span>
                ),
              },
              {
                key: "month",
                header: "Month",
                accessor: "month",
              },
              {
                key: "dueDate",
                header: "Due Date",
                cell: (row) => (
                  <span className={`text-xs font-semibold ${row.isOverdue ? "text-rose-500" : "text-foreground"}`}>
                    {new Date(row.dueDate).toLocaleDateString()} {row.isOverdue && `(${row.daysOverdue} days overdue)`}
                  </span>
                ),
              },
              {
                key: "remainingDue",
                header: "Total Due",
                cell: (row) => (
                  <span className="font-mono text-xs font-bold text-rose-500">
                    PKR {Number(row.remainingDue).toLocaleString()}
                  </span>
                ),
              },
              {
                key: "actions",
                header: "Actions",
                cell: (row) => (
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      onClick={() => handleSendWhatsAppReminders(row.id)}
                      disabled={busyReminder}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 text-xs font-bold border border-emerald-500/20 transition"
                    >
                      <MessageSquare className="size-3.5" />
                      <span>WhatsApp Reminder</span>
                    </button>
                  </div>
                ),
              },
            ]}
            rows={defaultersList}
            loading={loading}
            emptyTitle="No fee defaulters found"
            emptyDescription="All students are currently clear of overdue fees."
          />
        </div>
      )}

      {/* TAB CONTENT: SCHOOL BANK & RAAST SETTINGS */}
      {activeTab === "settings" && (
        <Card className="p-6 border border-border max-w-3xl">
          <form onSubmit={handleSaveBankSettings} className="space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <Building2 className="size-5 text-primary" />
                  School Bank Account & Raast Settings
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  These bank details are shown to parents on the portal and printed on 3-part bank challans.
                </p>
              </div>
              {bankForm.bankName && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Account Configured
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Bank Name *</Label>
                <Input
                  placeholder="e.g. Meezan Bank / HBL / Alfalah / Nayapay"
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Account Title *</Label>
                <Input
                  placeholder="e.g. The Noori Educator High School"
                  value={bankForm.accountTitle}
                  onChange={(e) => setBankForm({ ...bankForm, accountTitle: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">IBAN Number *</Label>
                <Input
                  placeholder="e.g. PK36MEZN0001234567890123"
                  value={bankForm.iban}
                  onChange={(e) => setBankForm({ ...bankForm, iban: e.target.value.toUpperCase() })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Raast ID / Registered Phone</Label>
                <Input
                  placeholder="e.g. 03001234567"
                  value={bankForm.raastId}
                  onChange={(e) => setBankForm({ ...bankForm, raastId: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">JazzCash Merchant / Till Number (Optional)</Label>
                <Input
                  placeholder="e.g. 03001122334"
                  value={bankForm.jazzcashNumber}
                  onChange={(e) => setBankForm({ ...bankForm, jazzcashNumber: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">EasyPaisa Merchant / Till Number (Optional)</Label>
                <Input
                  placeholder="e.g. 03451122334"
                  value={bankForm.easypaisaNumber}
                  onChange={(e) => setBankForm({ ...bankForm, easypaisaNumber: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Payment Instructions for Parents</Label>
              <Input
                placeholder="e.g. Please mention the student GR Number in the transfer description."
                value={bankForm.instructions}
                onChange={(e) => setBankForm({ ...bankForm, instructions: e.target.value })}
              />
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" disabled={savingBank} className="font-bold text-xs">
                {savingBank ? <Loader2 className="size-4 animate-spin mr-1.5" /> : <Check className="size-4 mr-1.5" />}
                {bankForm.bankName ? "Update Payment Settings" : "Save Payment Settings"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* 1-CLICK BULK GENERATOR MODAL */}
      <Modal
        open={genModalOpen}
        onOpenChange={setGenModalOpen}
        title="Generate Monthly Fee Vouchers"
        description="1-Click batch voucher generation for all active students or selected class."
      >
        <div className="space-y-4 text-xs">
          {/* Target Selector */}
          <div className="space-y-1.5">
            <Label>Target Students *</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setGenTarget("all")}
                className={`py-2 px-3 rounded-lg border font-semibold transition ${
                  genTarget === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                Entire School / Campus
              </button>
              <button
                type="button"
                onClick={() => setGenTarget("class")}
                className={`py-2 px-3 rounded-lg border font-semibold transition ${
                  genTarget === "class" ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                Specific Class
              </button>
            </div>
          </div>

          {genTarget === "class" && (
            <div className="space-y-1.5">
              <Label>Select Target Class *</Label>
              <select
                value={targetClassId}
                onChange={(e) => setTargetClassId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-border bg-background text-foreground text-xs"
              >
                <option value="">Choose Class</option>
                {classesList.map((c) => (
                  <option key={c.id || c._id} value={c.id || c._id}>
                    {c.name} ({c.grade}-{c.section || "A"})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Fee Amount (PKR) *</Label>
            <Input
              type="number"
              value={flatFeeAmount}
              onChange={(e) => setFlatFeeAmount(e.target.value)}
              placeholder="e.g. 5000"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Billing Month *</Label>
              <Input
                type="text"
                value={genMonth}
                onChange={(e) => setGenMonth(e.target.value)}
                placeholder="e.g. September 2026"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Due Date *</Label>
              <Input
                type="date"
                value={genDueDate}
                onChange={(e) => setGenDueDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Late Fee Fine (After Due Date) *</Label>
            <Input
              type="number"
              value={lateFee}
              onChange={(e) => setLateFee(e.target.value)}
              placeholder="e.g. 200"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-border">
            <Button variant="outline" size="sm" onClick={() => setGenModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={busyGen} onClick={handleGenerate} className="font-bold">
              {busyGen ? <Loader2 className="size-3.5 animate-spin mr-1" /> : <Check className="size-3.5 mr-1" />}
              Generate All Vouchers
            </Button>
          </div>
        </div>
      </Modal>

      {/* VERIFICATION QUEUE MODAL */}
      {verifyModalOpen && verifyingChallan && (
        <Modal
          open={verifyModalOpen}
          onOpenChange={setVerifyModalOpen}
          title={`Verify Payment Proof — Challan #${verifyingChallan.challanNo}`}
          description="Confirm bank credit and approve official stamped fee receipt."
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-muted/40 rounded-xl space-y-2 border border-border">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Student Name:</span>
                <span className="font-bold text-foreground">{verifyingChallan.studentId?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Challan Month:</span>
                <span className="font-semibold text-foreground">{verifyingChallan.month}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payable Amount:</span>
                <span className="font-mono font-bold text-foreground">PKR {Number(verifyingChallan.payableWithinDueDate).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Transaction ID (TID):</span>
                <span className="font-mono font-bold text-primary">{verifyingChallan.paymentProof?.transactionId || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payment Method:</span>
                <span className="font-bold text-foreground">{verifyingChallan.paymentProof?.paymentMethod || "Raast"}</span>
              </div>
            </div>

            {verifyingChallan.paymentProof?.screenshotUrl && (
              <div>
                <Label className="block mb-1 font-semibold">Payment Slip Screenshot:</Label>
                <div className="p-2 border border-border rounded-xl bg-card flex items-center justify-center max-h-48 overflow-hidden">
                  <img
                    src={verifyingChallan.paymentProof.screenshotUrl}
                    alt="Payment Slip"
                    className="max-h-44 object-contain rounded-lg"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Rejection Reason (If rejecting):</Label>
              <Input
                placeholder="e.g. Transaction ID not found in bank statement"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>

            <div className="pt-3 flex items-center justify-between border-t border-border">
              <Button
                variant="destructive"
                size="sm"
                disabled={busyVerify}
                onClick={() => handleRejectProof(verifyingChallan)}
                className="gap-1 font-bold"
              >
                <X className="size-3.5" />
                <span>Reject Proof</span>
              </Button>
              <Button
                size="sm"
                disabled={busyVerify}
                onClick={() => handleApproveProof(verifyingChallan)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1 font-bold"
              >
                {busyVerify ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
                <span>Approve & Issue Receipt</span>
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* MANUAL COUNTER CASH PAY MODAL */}
      {payModalOpen && activeChallan && (
        <Modal
          open={payModalOpen}
          onOpenChange={setPayModalOpen}
          title={`Collect Fee — Challan #${activeChallan.challanNo}`}
          description={`Record counter collection for ${activeChallan.studentId?.name || "Student"}`}
        >
          <div className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <Label>Paid Amount (PKR) *</Label>
              <Input
                type="number"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Payment Method *</Label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-border bg-background text-foreground text-xs"
              >
                <option value="Cash">Cash (Counter)</option>
                <option value="Raast">Raast (Direct)</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cheque">Cheque</option>
                <option value="JazzCash">JazzCash</option>
                <option value="EasyPaisa">EasyPaisa</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label>Remarks / Receipt Note</Label>
              <Input
                placeholder="Optional collection notes"
                value={payRemarks}
                onChange={(e) => setPayRemarks(e.target.value)}
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-border">
              <Button variant="outline" size="sm" onClick={() => setPayModalOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" disabled={busyPay} onClick={handleManualPay} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                {busyPay ? <Loader2 className="size-3.5 animate-spin mr-1" /> : <Check className="size-3.5 mr-1" />}
                Confirm Collection
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
