import {StorefrontPage} from "@/components/storefront-page";

export const instant = false;

export default async function ProductPage({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  const decoded = decodeURIComponent(id);
  return <StorefrontPage key={decoded} mode="product" productId={decoded} />;
}
