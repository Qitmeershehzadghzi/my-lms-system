/** ManageCampuses — School Admin campus management.
 *  Lists all campuses under the admin's school and allows adding new campuses. */
import { useState } from "react";
import { Building2, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { schoolApi } from "@/services/schoolApi";

export function ManageCampuses() {
  const { data: campuses, loading, refetch } = useFetch(() => schoolApi.getCampuses("mine"), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = campuses ?? [];

  const handleCreate = async () => {
    if (!name.trim()) {
      toast.error("Campus name is required");
      return;
    }
    setBusy(true);
    const res = await schoolApi.createCampus("mine", {
      name: name.trim(),
      location: location.trim(),
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not create campus");
      return;
    }
    toast.success("Campus created successfully", {
      description: `${res.data?.name} (Campus ${res.data?.campusNo})`,
    });
    setName("");
    setLocation("");
    setModalOpen(false);
    void refetch();
  };

  const columns = [
    {
      key: "campusNo",
      header: "#",
      className: "w-24 font-mono font-medium text-muted-foreground",
      cell: (row) => `Campus ${row.campusNo}`,
    },
    {
      key: "name",
      header: "Campus Name",
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Building2 className="size-4 text-primary" />
          <span className="font-semibold text-foreground">{row.name}</span>
        </div>
      ),
    },
    {
      key: "location",
      header: "Location",
      cell: (row) => <span className="text-sm">{row.location || "Main Location"}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <Badge variant={row.isActive ? "default" : "secondary"}>
          {row.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage Campuses"
        subtitle="School campuses — add and manage locations for your school."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="size-4" /> Add campus
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search campuses by name..."
        emptyTitle="No campuses found"
        emptyDescription="Create your first campus to assign principals, teachers and students."
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add Campus"
        description="Create a new campus under your school."
        footer={
          <Button disabled={!name.trim() || busy} onClick={() => void handleCreate()}>
            {busy ? "Creating..." : "Create campus"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Campus name *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. North Campus, City Branch"
            />
          </div>
          <div className="space-y-2">
            <Label>Location (optional)</Label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Main Road, Sector 5"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
