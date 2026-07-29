/** Settings — institute profile, admin users and branding preview. */
import { PageHeader } from "@/components/common/PageHeader";
import { Loader } from "@/components/common/Loader";
import { InstituteProfileCard } from "@/components/settings/InstituteProfileCard";
import { AdminUsersCard } from "@/components/settings/AdminUsersCard";
import { BrandingPreviewCard } from "@/components/settings/BrandingPreviewCard";
import { useFetch } from "@/hooks/useFetch";
import { settingsApi } from "@/services/settingsApi";

export function Settings() {
  const { data: profile, loading } = useFetch(() => settingsApi.getProfile(), []);
  const { data: admins, refetch } = useFetch(() => settingsApi.getAdmins(), []);

  return (
    <div>
      <PageHeader title="Settings" subtitle="Institute identity, admin access and theme." />
      {loading ? (
        <Loader />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          <InstituteProfileCard profile={profile} />
          <div className="space-y-4">
            <AdminUsersCard admins={admins ?? []} onChanged={refetch} />
            <BrandingPreviewCard />
          </div>
        </div>
      )}
    </div>
  );
}
