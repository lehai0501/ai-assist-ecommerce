import type {MetadataRoute} from "next";

import {getProducts} from "@/lib/store-service";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:4173";
  const catalog = await getProducts("vi");
  return [{url: base, changeFrequency: "daily", priority: 1}, {url: `${base}/search`, changeFrequency: "daily", priority: 0.8}, ...catalog.products.map((product) => ({url: `${base}/product/${product.id}`, changeFrequency: "weekly" as const, priority: 0.7}))];
}
