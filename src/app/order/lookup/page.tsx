import {StorefrontPage} from "@/components/storefront-page";

export const instant = false;

export default async function OrderLookupPage() {
  return <StorefrontPage mode="lookup" />;
}
