import {StorefrontPage} from "@/components/storefront-page";
import type {ProfileTab} from "@/components/storefront";

export const instant = false;

export default async function UserProfilePage({searchParams}: {searchParams: Promise<{tab?: string | string[]}>}) {
  const params = await searchParams;
  const raw = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const profileTab: ProfileTab = raw === "orders" || raw === "transactions" || raw === "security" ? raw : "overview";
  return <StorefrontPage mode="profile" profileTab={profileTab} />;
}
