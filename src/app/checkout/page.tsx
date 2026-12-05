import {StorefrontPage} from "@/components/storefront-page";

export const instant = false;

export default async function CheckoutPage({searchParams}: {searchParams: Promise<{product?: string; quantity?: string}>}) {
  const params = await searchParams;
  return <StorefrontPage mode="checkout" productId={params.product ? decodeURIComponent(params.product) : undefined} initialQuantity={params.quantity ? Number(params.quantity) : undefined} />;
}
