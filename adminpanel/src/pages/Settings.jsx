/** Settings — school identity via the real backend /schools API.
 *  Admin users and academic-year cards are marked pending backend
 *  implementation (no such backend routes exist yet). */
import { PageHeader } from "@/components/common/PageHeader";
import { Loader } from "@/components/common/Loader";
import { PendingModule } from "@/components/common/PendingModule";
import { InstituteProfileCard } from "@/components/settings/InstituteProfileCard";
import { BrandingPreviewCard } from "@/components/settings/BrandingPreviewCard";
import { useFetch } from "@/hooks/useFetch";
import { schoolApi } from "@/services/schoolApi";

export function Settings() {
  // Admins/superadmins see their own school via GET /schools.
  const { data: schools, loading } = useFetch(() => schoolApi.getSchools(), []);
  const school = schools?.[0] ?? null;

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="School identity, admin access and branding."
      />
      {loading ? (
        <Loader />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          <InstituteProfileCard school={school} />
          <div className="space-y-4">
            <PendingModule
              title="Admin users"
              description="Admin user management is pending backend implementation."
            />
            <PendingModule
              title="Academic year"
              description="Academic-year management is pending backend implementation."
            />
            <BrandingPreviewCard />
          </div>
        </div>
      )}
    </div>
  );
}
