import {StorefrontPage} from "@/components/storefront-page";

export const instant = false;

export default async function SearchPage({searchParams}: {searchParams: Promise<{q?: string; category?: string; filter?: string}>}) {
  const params = await searchParams;
  const query = params.q || "";
  const category = params.category || "all";
  const filter = params.filter || "all";
  return <StorefrontPage key={`${query}|${category}|${filter}`} mode="search" initialQuery={query} initialCategory={category} initialFilter={filter} />;
}
