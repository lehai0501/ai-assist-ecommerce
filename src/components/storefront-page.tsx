import {cookies} from "next/headers";

import {getBanners, getProducts, normalizeStoreLocale} from "@/lib/store-service";
import {STORE_AUTH_COOKIE} from "@/lib/store-auth-cookie";
import type {Banner, Product} from "@/lib/types";
import {Storefront, type StorefrontMode} from "./storefront";

type Props = {
  mode?: StorefrontMode;
  productId?: string;
  orderCode?: string;
  initialQuery?: string;
  initialCategory?: string;
  initialFilter?: string;
  initialQuantity?: number;
  profileTab?: import("./storefront").ProfileTab;
};

const LOCALE_COOKIE = "store-locale";

/** Render catalog routes with the shared server-side timed cache. */
export async function StorefrontPage(props: Props) {
  const cookieStore = await cookies();
  const initialLocale = normalizeStoreLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const mode = props.mode || "home";
  const needsProducts = mode === "home" || mode === "search" || mode === "product" || mode === "cart" || mode === "checkout";
  const needsBanners = mode === "home";
  let initialProducts: Product[] = [];
  let initialBanners: Banner[] = [];
  let initialCatalogError = "";
  let initialProductsLoaded = false;
  let initialBannersLoaded = false;

  if (needsProducts || needsBanners) {
    const [productsResult, bannersResult] = await Promise.allSettled([
      needsProducts ? getProducts(initialLocale) : Promise.resolve(null),
      needsBanners ? getBanners(initialLocale) : Promise.resolve(null),
    ]);
    if (needsProducts) {
      if (productsResult.status === "fulfilled" && productsResult.value?.success) {
        initialProducts = productsResult.value.products;
        initialProductsLoaded = true;
      } else {
        initialCatalogError = "CATALOG_UNAVAILABLE";
      }
    }
    if (bannersResult.status === "fulfilled" && bannersResult.value?.success) {
      initialBanners = bannersResult.value.banners;
      initialBannersLoaded = true;
    }
  }

  return (
    <Storefront
      {...props}
      initialLocale={initialLocale}
      initialProducts={initialProducts}
      initialBanners={initialBanners}
      initialProductsLoaded={initialProductsLoaded}
      initialBannersLoaded={initialBannersLoaded}
      initialHasAuthSession={Boolean(cookieStore.get(STORE_AUTH_COOKIE)?.value)}
      initialCatalogError={initialCatalogError}
    />
  );
}
