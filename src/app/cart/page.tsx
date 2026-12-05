import {StorefrontPage} from "@/components/storefront-page";

export const instant = false;

export default async function CartPage() {
  return <StorefrontPage mode="cart" />;
}
