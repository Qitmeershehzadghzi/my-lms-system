/** Settings — school profile, academic year, admin users and branding preview. */
import { PageHeader } from "@/components/common/PageHeader";
import { Loader } from "@/components/common/Loader";
import { InstituteProfileCard } from "@/components/settings/InstituteProfileCard";
import { AdminUsersCard } from "@/components/settings/AdminUsersCard";
import { BrandingPreviewCard } from "@/components/settings/BrandingPreviewCard";
import { AcademicYearCard } from "@/components/settings/AcademicYearCard";
import { useFetch } from "@/hooks/useFetch";
import { settingsApi } from "@/services/settingsApi";
export function Settings() {
  const { data: profile, loading } = useFetch(() => settingsApi.getProfile(), []);
  const { data: admins, refetch: refetchAdmins } = useFetch(() => settingsApi.getAdmins(), []);
  const { data: years, refetch: refetchYears } = useFetch(() => settingsApi.getAcademicYears(), []);
  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="School identity, academic calendar and admin access."
      />
      {loading ? (
        <Loader />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          <InstituteProfileCard profile={profile} />
          <div className="space-y-4">
            <AdminUsersCard admins={admins ?? []} onChanged={refetchAdmins} />
            <AcademicYearCard years={years ?? []} onChanged={refetchYears} />
            <BrandingPreviewCard />
          </div>
        </div>
      )}
    </div>
  );
}
