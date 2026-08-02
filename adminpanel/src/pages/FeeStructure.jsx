/** FeeStructure — set and edit tuition amounts per class and term. */
import { useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { feeApi } from "@/services/feeApi";
import { formatMoney } from "@/utils/formatters";
export function FeeStructure() {
  const { data: rows, loading, refetch } = useFetch(() => feeApi.getStructure(), []);
  const [draft, setDraft] = useState({});
  const [editingId, setEditingId] = useState(null);
  const startEdit = (row) => {
    setEditingId(row.id);
    setDraft((d) => ({ ...d, [row.id]: String(row.amount) }));
  };
  const save = async (row) => {
    const amount = Number(draft[row.id]);
    if (Number.isNaN(amount) || amount <= 0) {
      toast.error("Enter a valid amount.");
      return;
    }
    const res = await feeApi.updateStructure(row.id, amount);
    toast.success(res.message, { description: `${row.className} · ${row.term}` });
    setEditingId(null);
    void refetch();
  };
  const columns = [
    {
      key: "className",
      header: "Class",
      sortable: true,
      cell: (row) => <p className="font-medium">{row.className}</p>,
    },
    {
      key: "term",
      header: "Term",
      sortable: true,
      cell: (row) => (
        <Badge variant="secondary" className="font-normal">
          {row.term}
        </Badge>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      sortable: true,
      value: (row) => row.amount,
      cell: (row) =>
        editingId === row.id ? (
          <div className="flex items-center gap-2">
            <Input
              type="number"
              className="w-28"
              defaultValue={draft[row.id]}
              onChange={(e) => setDraft((d) => ({ ...d, [row.id]: e.target.value }))}
              autoFocus
            />
            <Button size="sm" onClick={() => save(row)}>
              <Save className="size-3" /> Save
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="font-medium">{formatMoney(row.amount)}</span>
            <Button variant="ghost" size="sm" onClick={() => startEdit(row)}>
              Edit
            </Button>
          </div>
        ),
    },
  ];
  return (
    <div>
      <PageHeader
        title="Fee Structure"
        subtitle="Annual tuition amounts per class for each billing term."
      />
      <DataTable
        columns={columns}
        rows={rows ?? []}
        loading={loading}
        rowKey={(r) => r.id}
        searchable={false}
        pageSize={20}
        emptyTitle="No fee structure set"
        emptyDescription="Add fee items per class and term."
      />
    </div>
  );
}
