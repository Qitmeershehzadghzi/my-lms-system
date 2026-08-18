import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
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

export function FeeStructure() {
  const { data: structuresData, loading, refetch } = useFetch(() => feeApi.getFeeStructures(), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [feeType, setFeeType] = useState("Tuition Fee");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [frequency, setFrequency] = useState("Monthly");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(structuresData?.data)
    ? structuresData.data
    : Array.isArray(structuresData)
      ? structuresData
      : [];

  const handleCreate = async () => {
    if (!title.trim() || !amount || !dueDate) {
      toast.error("Title, amount, and due date are required");
      return;
    }
    setBusy(true);
    const res = await feeApi.createFeeStructure({
      title: title.trim(),
      feeType,
      amount: Number(amount),
      dueDate,
      frequency,
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not create fee structure");
      return;
    }
    toast.success("Fee structure created");
    setTitle("");
    setAmount("");
    setDueDate("");
    setModalOpen(false);
    void refetch();
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure?")) return;
    const res = await feeApi.deleteFeeStructure(id);
    if (res.success) {
      toast.success("Fee structure deleted");
      void refetch();
    } else {
      toast.error(res.message || "Could not delete");
    }
  };

  const columns = [
    {
      key: "title",
      header: "Title",
      sortable: true,
      cell: (r) => <span className="font-semibold">{r.title}</span>,
    },
    { key: "feeType", header: "Type", cell: (r) => <Badge variant="outline">{r.feeType}</Badge> },
    {
      key: "amount",
      header: "Amount",
      cell: (r) => <span className="font-mono font-semibold">PKR {r.amount}</span>,
    },
    { key: "dueDate", header: "Due Date", cell: (r) => new Date(r.dueDate).toLocaleDateString() },
    { key: "frequency", header: "Frequency", cell: (r) => r.frequency },
    {
      key: "actions",
      header: "Actions",
      cell: (r) => (
        <Button variant="ghost" size="icon" onClick={() => void handleDelete(r.id)}>
          <Trash2 className="size-4 text-destructive" />
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Fee Structure"
        subtitle="Configure tuition, admission, exam, and transport fee packages."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="size-4 mr-2" /> Add Fee Structure
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search fee structures..."
        emptyTitle="No fee structures found"
        emptyDescription="Create fee packages for your school."
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add Fee Structure"
        description="Define a new fee head and amount."
        footer={
          <Button
            disabled={!title.trim() || !amount || !dueDate || busy}
            onClick={() => void handleCreate()}
          >
            {busy ? "Saving..." : "Save Fee Structure"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Title *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Grade 9 Monthly Tuition"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Fee Type</Label>
              <select
                className="field field-select h-10"
                value={feeType}
                onChange={(e) => setFeeType(e.target.value)}
              >
                {[
                  "Tuition Fee",
                  "Admission Fee",
                  "Exam Fee",
                  "Transport Fee",
                  "Library Fee",
                  "Miscellaneous",
                ].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Amount (PKR) *</Label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="5000"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Due Date *</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Frequency</Label>
              <select
                className="field field-select h-10"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
              >
                {["Monthly", "One-Time", "Termly", "Yearly"].map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
