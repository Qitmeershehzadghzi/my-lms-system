import { useState, useEffect } from "react";
import {
  School,
  Building2,
  Mail,
  Phone,
  MapPin,
  Shield,
  CheckCircle2,
  Save,
  FileText,
  Globe,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader } from "@/components/common/Loader";
import { useFetch } from "@/hooks/useFetch";
import { schoolApi } from "@/services/schoolApi";
import { useNavigate } from "react-router-dom";

export function InstituteProfile() {
  const navigate = useNavigate();
  const { data: schoolsData, loading, refetch } = useFetch(() => schoolApi.getSchools(), []);

  const school = Array.isArray(schoolsData?.data)
    ? schoolsData.data[0]
    : Array.isArray(schoolsData)
      ? schoolsData[0]
      : schoolsData?.data || schoolsData;

  const [campuses, setCampuses] = useState([]);
  const [loadingCampuses, setLoadingCampuses] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    tagline: "",
    code: "",
    contactEmail: "",
    contactPhone: "",
    address: "",
    city: "",
  });

  useEffect(() => {
    if (school) {
      setFormData({
        name: school.name || "",
        tagline: school.tagline || "",
        code: school.code || "",
        contactEmail: school.contactEmail || "",
        contactPhone: school.contactPhone || "",
        address: school.address || "",
        city: school.city || "",
      });

      if (school.id || school._id) {
        setLoadingCampuses(true);
        schoolApi
          .getCampuses(school.id || school._id)
          .then((res) => {
            const data = res?.data || res || [];
            setCampuses(Array.isArray(data) ? data : []);
          })
          .catch(() => setCampuses([]))
          .finally(() => setLoadingCampuses(false));
      }
    }
  }, [school]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!school) {
      toast.error("No school context found to update");
      return;
    }
    if (!formData.name.trim()) {
      toast.error("Institute Name is required");
      return;
    }

    setSaving(true);
    const targetId = school.id || school._id;
    const res = await schoolApi.updateSchool(targetId, {
      name: formData.name.trim(),
      tagline: formData.tagline.trim(),
      contactEmail: formData.contactEmail.trim(),
      contactPhone: formData.contactPhone.trim(),
      address: formData.address.trim(),
      city: formData.city.trim(),
    });
    setSaving(false);

    if (res.success) {
      toast.success(res.message || "Institute profile updated successfully");
      void refetch();
    } else {
      toast.error(res.message || "Failed to update institute profile");
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institute Profile"
        subtitle="Manage official identity, institutional registration, contact channels, and official document branding."
      />

      {/* Hero School Identity Banner */}
      <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
              <School className="size-8" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-2xl font-bold font-display tracking-tight text-foreground">
                  {formData.name || "School Institute"}
                </h2>
                <Badge variant="default" className="font-mono text-xs px-2.5 py-0.5">
                  Code: {formData.code || "N/A"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {formData.tagline || "Official Educational Institution Profile"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="px-3 py-1 text-xs">
              <Building2 className="size-3.5 mr-1 text-primary" /> {campuses.length} Active{" "}
              {campuses.length === 1 ? "Campus" : "Campuses"}
            </Badge>
            <Badge
              variant="outline"
              className="px-3 py-1 text-xs text-success border-success/30 bg-success/10"
            >
              <CheckCircle2 className="size-3.5 mr-1" /> Active Tenant
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Edit Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                <School className="size-5 text-primary" /> General Institution Information
              </CardTitle>
              <CardDescription>
                These official details are printed on Student QR ID Cards, 3-Part Bank Challans,
                Urdu Report Cards, and Leaving Certificates.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="name">
                      Institute / School Full Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => handleChange("name", e.target.value)}
                      placeholder="e.g. Beaconhouse Grammar School System"
                      required
                    />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="tagline">Motto / Tagline</Label>
                    <Input
                      id="tagline"
                      value={formData.tagline}
                      onChange={(e) => handleChange("tagline", e.target.value)}
                      placeholder="e.g. Excellence in Character & Knowledge"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contactEmail">Official Contact Email</Label>
                    <div className="relative">
                      <Mail className="size-4 text-muted-foreground absolute left-3 top-3" />
                      <Input
                        id="contactEmail"
                        type="email"
                        className="pl-9"
                        value={formData.contactEmail}
                        onChange={(e) => handleChange("contactEmail", e.target.value)}
                        placeholder="info@school.edu.pk"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contactPhone">Contact Phone / Landline</Label>
                    <div className="relative">
                      <Phone className="size-4 text-muted-foreground absolute left-3 top-3" />
                      <Input
                        id="contactPhone"
                        className="pl-9"
                        value={formData.contactPhone}
                        onChange={(e) => handleChange("contactPhone", e.target.value)}
                        placeholder="+92 42 35890000"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <div className="relative">
                      <Globe className="size-4 text-muted-foreground absolute left-3 top-3" />
                      <Input
                        id="city"
                        className="pl-9"
                        value={formData.city}
                        onChange={(e) => handleChange("city", e.target.value)}
                        placeholder="Lahore, Karachi, Islamabad..."
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="code">Institution Code (GR Prefix)</Label>
                    <div className="relative">
                      <Shield className="size-4 text-muted-foreground absolute left-3 top-3" />
                      <Input
                        id="code"
                        disabled
                        className="pl-9 bg-muted/50 font-mono font-bold cursor-not-allowed"
                        value={formData.code}
                      />
                    </div>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="address">Head Office / Main Campus Address</Label>
                    <Textarea
                      id="address"
                      rows={3}
                      value={formData.address}
                      onChange={(e) => handleChange("address", e.target.value)}
                      placeholder="e.g. Plot # 45, Sector B, Phase 5, DHA..."
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-3 border-t">
                  <Button type="submit" disabled={saving}>
                    <Save className="size-4 mr-2" />{" "}
                    {saving ? "Saving Changes..." : "Save Institute Profile"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Side Panel: Campuses & Document Previews */}
        <div className="space-y-6">
          {/* Associated Campuses */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Building2 className="size-4 text-primary" /> Associated Campuses
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-primary"
                  onClick={() => navigate("/campuses")}
                >
                  Manage
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loadingCampuses ? (
                <div className="py-4 text-center text-xs text-muted-foreground">
                  Loading campuses...
                </div>
              ) : campuses.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">No campuses registered yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {campuses.map((c) => (
                    <div
                      key={c.id || c._id}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 transition"
                    >
                      <div>
                        <p className="text-sm font-semibold text-foreground">{c.name}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <MapPin className="size-3" />{" "}
                          {c.location || formData.city || "Main Location"}
                        </p>
                      </div>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        Campus #{c.campusNo || 1}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Official Document Integration Notice */}
          <Card className="border-primary/20 bg-primary/[0.02]">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <FileText className="size-4 text-primary" /> Document Auto-Branding
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-2">
              <p>
                Your institute name, code, and contact information are automatically integrated
                into:
              </p>
              <ul className="list-disc list-inside space-y-1 text-foreground/80 font-medium">
                <li>3-Part Bank Fee Challan Vouchers</li>
                <li>Official Bilingual Urdu Report Cards</li>
                <li>Student QR Gate Identity Cards</li>
                <li>Staff Salary Pay Slips</li>
                <li>Automated WhatsApp Parent Notifications</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
