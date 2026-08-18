import { useState } from "react";
import { Plus } from "lucide-react";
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
import { studentApi } from "@/services/studentApi";

export function FeeCollection() {
  const { data: collectionsData, loading, refetch } = useFetch(() => feeApi.getCollections(), []);
  const { data: structuresData } = useFetch(() => feeApi.getFeeStructures(), []);
  const { data: studentsData } = useFetch(() => studentApi.getStudents(), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [feeStructureId, setFeeStructureId] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(collectionsData?.data)
    ? collectionsData.data
    : Array.isArray(collectionsData)
      ? collectionsData
      : [];
  const structuresList = Array.isArray(structuresData?.data)
    ? structuresData.data
    : Array.isArray(structuresData)
      ? structuresData
      : [];
  const studentsList = Array.isArray(studentsData?.data)
    ? studentsData.data
    : Array.isArray(studentsData)
      ? studentsData
      : [];

  const handleCollect = async () => {
    if (!studentId || !feeStructureId || !amountPaid) {
      toast.error("Student, fee structure, and amount are required");
      return;
    }
    setBusy(true);
    const res = await feeApi.collectFee({
      studentId,
      feeStructureId,
      amountPaid: Number(amountPaid),
      paymentMethod,
      remarks,
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not record fee payment");
      return;
    }
    toast.success("Fee payment recorded successfully", {
      description: `Receipt: ${res.data?.receiptNo}`,
    });
    setStudentId("");
    setFeeStructureId("");
    setAmountPaid("");
    setRemarks("");
    setModalOpen(false);
    void refetch();
  };

  const columns = [
    {
      key: "receiptNo",
      header: "Receipt #",
      cell: (r) => <span className="font-mono font-medium">{r.receiptNo}</span>,
    },
    {
      key: "student",
      header: "Student",
      cell: (r) => `${r.studentId?.name || "Student"} (${r.studentId?.grNumber || "N/A"})`,
    },
    { key: "feeHead", header: "Fee Head", cell: (r) => r.feeStructureId?.title || "N/A" },
    {
      key: "amountPaid",
      header: "Amount Paid",
      cell: (r) => <span className="font-semibold text-success font-mono">PKR {r.amountPaid}</span>,
    },
    {
      key: "paymentMethod",
      header: "Method",
      cell: (r) => <Badge variant="outline">{r.paymentMethod}</Badge>,
    },
    {
      key: "paymentDate",
      header: "Date",
      cell: (r) => new Date(r.paymentDate).toLocaleDateString(),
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
  ];

  return (
    <div>
      <PageHeader
        title="Fee Collection"
        subtitle="Record fee payments, issue receipt numbers, and track paid accounts."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="size-4 mr-2" /> Record Fee Payment
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search collection records by receipt or student..."
        emptyTitle="No fee collections recorded"
        emptyDescription="Record student fee payments to generate receipts."
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Record Fee Payment"
        description="Select a student and fee structure to issue a receipt."
        footer={
          <Button
            disabled={!studentId || !feeStructureId || !amountPaid || busy}
            onClick={() => void handleCollect()}
          >
            {busy ? "Recording..." : "Record Payment"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Student *</Label>
            <select
              className="field field-select h-10"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            >
              <option value="">Select Student</option>
              {studentsList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.grNumber})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Fee Structure *</Label>
            <select
              className="field field-select h-10"
              value={feeStructureId}
              onChange={(e) => {
                setFeeStructureId(e.target.value);
                const fs = structuresList.find((x) => x.id === e.target.value);
                if (fs) setAmountPaid(fs.amount);
              }}
            >
              <option value="">Select Fee Package</option>
              {structuresList.map((fs) => (
                <option key={fs.id} value={fs.id}>
                  {fs.title} - PKR {fs.amount}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Amount Paid (PKR) *</Label>
              <Input
                type="number"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                placeholder="5000"
              />
            </div>
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <select
                className="field field-select h-10"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                {["Cash", "Online", "Cheque", "Bank Transfer"].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Remarks (optional)</Label>
            <Input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Paid via Cash Counter"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
