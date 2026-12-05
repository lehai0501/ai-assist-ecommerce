import {StorefrontPage} from "@/components/storefront-page";

export const instant = false;

export default async function OrderPage({params}: {params: Promise<{code: string}>}) {
  const {code} = await params;
  const decoded = decodeURIComponent(code);
  return <StorefrontPage key={decoded} mode="order" orderCode={decoded} />;
}
