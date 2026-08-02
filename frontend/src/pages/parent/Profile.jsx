import { ProfilePage } from "@/pages/shared/ProfilePage";

/** Parent profile — reuses the shared profile page with a parent subtitle. */
export default function ParentProfile() {
  return <ProfilePage subtitle="Your parent account information." />;
}
