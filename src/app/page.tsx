import {StorefrontPage} from "@/components/storefront-page";

export const instant = false;

export default async function Home() {
  return <StorefrontPage mode="home" />;
}
