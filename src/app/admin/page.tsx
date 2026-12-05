import {cookies} from "next/headers";

import {AdminContentStudio, type AdvisorStatus} from "@/components/admin-content-studio";
import {ADMIN_COOKIE, isAdminSession} from "@/lib/admin-auth";
import {getAdvisorSettings, getAdvisorSettingsStatus} from "@/lib/advisor-settings";
import {DEFAULT_ADVISOR_SETTINGS} from "@/lib/advisor-types";
import {getProducts} from "@/lib/store-service";

export const instant = false;

export default async function AdminPage() {
  const cookieStore = await cookies();
  const authenticated = isAdminSession(cookieStore.get(ADMIN_COOKIE)?.value);
  const catalog = await getProducts("vi");
  let advisorSettings = DEFAULT_ADVISOR_SETTINGS;
  let advisorStatus: AdvisorStatus | null = null;
  if (authenticated) {
    try {
      advisorSettings = await getAdvisorSettings();
      advisorStatus = getAdvisorSettingsStatus(catalog.products.map((product) => product.id));
    } catch {
      advisorStatus = null;
    }
  }
  return <AdminContentStudio products={catalog.products} initialAuthenticated={authenticated} initialAdvisorSettings={advisorSettings} initialAdvisorStatus={advisorStatus} />;
}
