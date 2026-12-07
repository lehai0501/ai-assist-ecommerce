"use client";

import Image from "next/image";
import Link from "next/link";
import {useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore} from "react";
import {useRouter} from "next/navigation";
import type {FormEvent, ReactNode} from "react";
import {
  AlertCircle, ArrowLeft, ArrowRight, BadgeCheck, Check, ChevronLeft,
  ChevronDown, ChevronRight, Clock3, Copy, CreditCard, Download, Flame,
  Coins, Globe2, Grid2X2, Headphones, Heart, Home, Landmark, LockKeyhole, Package, PackageCheck, RotateCw,
  ReceiptText, Search, ShieldCheck, ShoppingCart, Sparkles, Tag, UserRound, X, Zap, Menu,
} from "lucide-react";

import {getCopy} from "@/lib/i18n";
import {localeNames} from "@/lib/i18n";
import {LOCALES, type Banner, type Locale, type Order, type Product} from "@/lib/types";
import type {Copy as StoreCopy} from "@/lib/i18n";
import {deliveryText} from "@/lib/delivery-display";
import {paymentQrSource} from "@/lib/payment-display";
import {AdvisorProgressView} from "@/components/advisor-progress";
import {readAdvisorStream, type AdvisorRun} from "@/lib/advisor-progress";

const SUPPORT_URL = "https://t.me/arjso1612";
const CART_KEY = "shop-premium-store-cart";
const LOCALE_KEY = "store-locale";
const LOCALE_COOKIE = "store-locale";
const STORE_EVENT = "shop-premium-store-change";
const AUTH_EVENT = "shop-premium-store-auth-change";
const TERMINAL = new Set(["delivered", "refunded", "cancelled", "manual_review"]);

// Keep the homepage rail curated instead of mirroring the full catalog.
// Update this list when the store's preferred homepage categories change.
const HOME_CATEGORY_KEYS = ["chatgpt", "capcut", "gemini", "tools", "youtube"];

export type StorefrontMode = "home" | "search" | "product" | "cart" | "checkout" | "lookup" | "order" | "account" | "profile";
export type ProfileTab = "overview" | "orders" | "transactions" | "security";
type CartState = {productId: string; quantity: number};
export type StorefrontProps = {
  mode?: StorefrontMode;
  productId?: string;
  orderCode?: string;
  initialQuery?: string;
  initialCategory?: string;
  initialFilter?: string;
  initialQuantity?: number;
  initialLocale?: Locale;
  initialProducts?: Product[];
  initialBanners?: Banner[];
  initialProductsLoaded?: boolean;
  initialBannersLoaded?: boolean;
  initialHasAuthSession?: boolean;
  initialAccount?: Account | null;
  initialCatalogError?: string;
  profileTab?: ProfileTab;
};
type Props = StorefrontProps;
type ProductAction = (product: Product, quantity?: number) => void;
type ProductGridProps = {products: Product[]; locale: Locale; onBuy: ProductAction; onAdd: (product: Product) => void; rail?: boolean};
type CreatedOrderHandler = (order: Order) => void;

type HomeViewProps = {
  products: Product[];
  featured: Product[];
  best: Product[];
  banners: Banner[];
  bannerIndex: number;
  loading: boolean;
  error: string;
  locale: Locale;
  copy: StoreCopy;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (index: number) => void;
  onBuy: ProductAction;
  onAdd: (product: Product) => void;
  onRetry: () => void;
};

type SearchViewProps = {
  products: Product[];
  categories: string[];
  category: string;
  query: string;
  loading: boolean;
  error: string;
  locale: Locale;
  copy: StoreCopy;
  onQuery: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onBuy: ProductAction;
  onAdd: (product: Product) => void;
  onRetry: () => void;
};
type ProductViewProps = {
  product: Product | null;
  products: Product[];
  loading: boolean;
  locale: Locale;
  copy: StoreCopy;
  onBuy: ProductAction;
  onAdd: (product: Product) => void;
};
type CartViewProps = {
  product: Product | null;
  cart: CartState | null;
  loading: boolean;
  locale: Locale;
  copy: StoreCopy;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
  onCheckout: () => void;
};
type CheckoutViewProps = {
  product: Product | null;
  quantity?: number;
  locale: Locale;
  copy: StoreCopy;
  onCreated: CreatedOrderHandler;
};
type CheckoutFormProps = {
  product: Product;
  initialQuantity?: number;
  locale: Locale;
  copy: StoreCopy;
  onCreated: CreatedOrderHandler;
};
type LookupViewProps = {copy: StoreCopy; onFound: (code: string) => void};
type LookupFormProps = {copy: StoreCopy; onFound: (code: string) => void};
type AccountOrder = {
  publicCode: string;
  status: string;
  productName: string;
  amount: number;
  currency: string;
  createdAt?: string | null;
  paidAt?: string | null;
  deliveredAt?: string | null;
};
type Account = {id: string; name: string; email: string; createdAt?: string; orderCodes?: string[]; orders?: AccountOrder[]};
type AccountViewProps = {copy: StoreCopy; locale: Locale};
type ProfileViewProps = {copy: StoreCopy; locale: Locale; tab: ProfileTab};
type OrderViewProps = {
  order: Order | null;
  loading: boolean;
  error: string;
  locale: Locale;
  copy: StoreCopy;
  onRefresh: () => void;
  onCancel: () => Promise<void>;
  onToast: (message: string) => void;
};
type OrderPanelProps = {
  order: Order;
  locale: Locale;
  copy: StoreCopy;
  onRefresh: () => void;
  onToast: (message: string) => void;
};
type BenefitProps = {icon: ReactNode; title: string; detail: string};
type SectionHeadingProps = {icon: ReactNode; title: string; detail?: string; action?: string; href?: string};
type BreadcrumbsProps = {copy: StoreCopy; current: string};
type EmptyRouteProps = {icon: ReactNode; title: string; detail?: string; href: string; label: string};

function money(value: number, locale: Locale) {
  const language = locale === "vi" ? "vi-VN" : locale === "ru" ? "ru-RU" : locale === "hi" ? "hi-IN" : "en-US";
  return new Intl.NumberFormat(language, {style: "currency", currency: "VND", maximumFractionDigits: 0}).format(value);
}

function usdt(value: number) {
  return `${Number(value || 0).toFixed(4).replace(/0+$/, "").replace(/\.$/, "")} USDT`;
}

function countNumber(value: number, locale: Locale) {
  const language = locale === "vi" ? "vi-VN" : locale === "ru" ? "ru-RU" : locale === "hi" ? "hi-IN" : "en-US";
  return new Intl.NumberFormat(language).format(Math.max(0, Math.trunc(value || 0)));
}

function replaceCopy(value: string, replacements: Record<string, string | number>) {
  return Object.entries(replacements).reduce(
    (result, [key, replacement]) => result.replace(`{${key}}`, String(replacement)),
    value,
  );
}

function stockLabel(product: Product, copy: StoreCopy) {
  if (product.stockKnown === false || typeof product.stock !== "number") return copy.stockUnknown;
  if (product.stock <= 0) return copy.outOfStock;
  return replaceCopy(copy.stockRemaining, {count: product.stock});
}

function variantStockLabel(variant: NonNullable<Product["variants"]>[number], copy: StoreCopy) {
  if (variant.stockKnown === false || typeof variant.stock !== "number") return copy.stockUnknown;
  if (variant.stock <= 0) return copy.outOfStock;
  return replaceCopy(copy.stockRemaining, {count: variant.stock});
}

function discountPercent(product: Product) {
  if (!product.originalPrice || product.originalPrice <= product.price) return 0;
  return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
}

function collapseProductGroups(products: Product[]) {
  const seen = new Set<string>();
  return products.filter((product) => {
    if (!product.groupId) return true;
    if (seen.has(product.groupId)) return false;
    seen.add(product.groupId);
    return true;
  });
}

function formatAccountDate(value: string, locale: Locale) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const language = locale === "vi" ? "vi-VN" : locale === "ru" ? "ru-RU" : locale === "hi" ? "hi-IN" : "en-US";
  return new Intl.DateTimeFormat(language, {dateStyle: "medium"}).format(parsed);
}

function accountOrderStatus(status: string, copy: ReturnType<typeof getCopy>) {
  const labels: Record<string, string> = {
    pending_payment: copy.waitingPayment,
    paid: copy.preparing,
    processing: copy.preparing,
    delivered: copy.delivered,
    manual_review: copy.manualReview,
    refunded: copy.refunded,
    cancelled: copy.cancelled,
  };
  return labels[status] || copy.preparing;
}

function categoryName(value: string, copy: ReturnType<typeof getCopy>) {
  if (value === "all") return copy.all;
  return value.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function searchHref(query = "", category = "", filter = "") {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (category && category !== "all") params.set("category", category);
  if (filter && filter !== "all") params.set("filter", filter);
  const suffix = params.toString();
  return suffix ? `/search?${suffix}` : "/search";
}

function productHref(id: string) { return `/product/${encodeURIComponent(id)}`; }

function errorText(code: string, copy: ReturnType<typeof getCopy>) {
  if (["ORDER_NOT_FOUND", "ORDER_ACCESS_DENIED"].includes(code)) return copy.errorNotFound;
  if (code === "ORDER_PASSWORD_REQUIRED") return copy.lookupPasswordRequired;
  if (code === "ORDER_PASSWORD_INVALID") return copy.lookupPasswordInvalid;
  if (["EMAIL_INVALID", "CUSTOMER_EMAIL_INVALID"].includes(code)) return copy.invalidEmail;
  if (code === "PHONE_INVALID") return copy.invalidPhone;
  if (code === "CONTACT_REQUIRED") return copy.requiredContact;
  if (["PAYMENT_UNAVAILABLE", "PAYMENT_QR_UNAVAILABLE", "PAYMENT_AMOUNT_MISMATCH", "CORE_API_NOT_CONFIGURED", "CORE_API_UNAVAILABLE", "USDT_UNAVAILABLE", "USDT_NOT_SUPPORTED"].includes(code)) return copy.paymentUnavailable;
  return copy.errorGeneric;
}

function MobileMenu({copy, account, locale, onLocaleChange}: {copy: StoreCopy; account: Account | null; locale: Locale; onLocaleChange: (locale: Locale) => void}) {
  const [open, setOpen] = useState(false);
  return <div className={open ? "mobile-menu open" : "mobile-menu"}><button className="mobile-menu-button" type="button" aria-label={open ? copy.close : copy.catalogMenu} aria-expanded={open} onClick={() => setOpen((value) => !value)}>{open ? <X size={25} /> : <Menu size={22} />}</button>{open ? <><button className="mobile-menu-backdrop" type="button" aria-label={copy.close} onClick={() => setOpen(false)} /><aside className="mobile-menu-panel" aria-label={copy.catalogMenu}><div className="mobile-menu-title"><div><strong>{copy.brand}</strong></div><button className="mobile-menu-close" type="button" aria-label={copy.close} onClick={() => setOpen(false)}><X size={25} /></button></div><div className="mobile-menu-language"><Globe2 size={18} aria-hidden="true" /><label className="sr-only" htmlFor="mobile-language">Language</label><select id="mobile-language" aria-label="Language" value={locale} onChange={(event) => onLocaleChange(event.target.value as Locale)}>{LOCALES.map((item) => <option key={item} value={item}>{localeNames[item]}</option>)}</select></div>{account ? <div className="mobile-menu-account"><UserRound size={22} /><span><strong>{account.name}</strong><small>{account.email}</small></span></div> : null}<nav className="mobile-menu-links" aria-label={copy.primaryNav}><Link href="/"><Home size={18} />{copy.home}</Link><Link href={account ? "/user/profile" : "/account"}><UserRound size={18} />{account ? copy.manageAccount : copy.accountAction}</Link><Link href="/user/profile?tab=orders"><ShoppingCart size={18} />{copy.orderHistory}</Link><Link href="/user/profile?tab=transactions"><ReceiptText size={18} />{copy.transactionHistory}</Link><Link href="/search"><Heart size={18} />{copy.favorites}</Link><span className="mobile-menu-divider" /><Link href="/search"><Grid2X2 size={18} />{copy.allCategories}</Link><Link href="/search?filter=featured"><Sparkles size={18} />{copy.featured}</Link><Link href="/search?filter=best"><Flame size={18} />{copy.bestSellers}</Link><Link href="/search?filter=new"><Tag size={18} />{copy.promotions}</Link><Link href="/order/lookup"><RotateCw size={18} />{copy.lookup}</Link></nav></aside></> : null}</div>;
}

function subscribeStore(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(STORE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(STORE_EVENT, onStoreChange);
  };
}

function localeSnapshot() {
  return window.localStorage.getItem(LOCALE_KEY) || "vi";
}

function cartSnapshot() {
  return window.localStorage.getItem(CART_KEY) || "";
}

function parseCart(value: string): CartState | null {
  try {
    const parsed = JSON.parse(value || "null") as CartState | null;
    if (!parsed?.productId) return null;
    return {productId: parsed.productId, quantity: Math.max(1, Math.min(100, Number(parsed.quantity) || 1))};
  } catch {
    return null;
  }
}

export function Storefront({mode = "home", productId, orderCode, initialQuery = "", initialCategory = "all", initialFilter = "all", initialQuantity, initialLocale = "vi", initialProducts = [], initialBanners = [], initialProductsLoaded = false, initialBannersLoaded = false, initialHasAuthSession = false, initialAccount = null, initialCatalogError = "", profileTab = "overview"}: Props) {
  const router = useRouter();
  const needsProducts = mode === "home" || mode === "search" || mode === "product" || mode === "cart" || mode === "checkout";
  const needsBanners = mode === "home";
  const needsCatalog = needsProducts;
  const storedLanguage = useSyncExternalStore(subscribeStore, localeSnapshot, () => initialLocale);
  const locale: Locale = storedLanguage === "en" || storedLanguage === "hi" || storedLanguage === "ru" ? storedLanguage : "vi";
  const storedCartValue = useSyncExternalStore(subscribeStore, cartSnapshot, () => "");
  const cart = useMemo(() => parseCart(storedCartValue), [storedCartValue]);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [banners, setBanners] = useState<Banner[]>(initialBanners);
  const [loading, setLoading] = useState(needsProducts && !initialProductsLoaded);
  const [error, setError] = useState(initialCatalogError ? getCopy(initialLocale).errorGeneric : "");
  const [version, setVersion] = useState(0);
  const [query, setQuery] = useState(initialQuery);
  const category = initialCategory || "all";
  const [bannerIndex, setBannerIndex] = useState(0);
  const [toast, setToast] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [orderError, setOrderError] = useState("");
  const [orderLoading, setOrderLoading] = useState(mode === "order");
  const [headerAccount, setHeaderAccount] = useState<Account | null>(initialAccount);
  const accountRefreshStarted = useRef(false);
  const copy = getCopy(locale);
  const heroBanners = useMemo(() => banners.filter((banner) => (banner.placement || "hero") === "hero"), [banners]);

  useEffect(() => {
    document.documentElement.lang = locale;
    if (!needsCatalog) return;
    // The server already rendered this catalog. Avoid downloading the same
    // products and banners again before the user can interact with the page.
    if (
      locale === initialLocale
      && initialProductsLoaded
      && (!needsBanners || initialBannersLoaded)
      && version === 0
    ) {
      return;
    }
    const controller = new AbortController();
    const productRequest = needsProducts
      ? fetch(`/api/store/products?locale=${locale}`, {cache: "no-store", signal: controller.signal})
      : Promise.resolve(null);
    const bannerRequest = needsBanners
      ? fetch(`/api/store/banners?locale=${locale}`, {cache: "no-store", signal: controller.signal})
      : Promise.resolve(null);
    Promise.all([productRequest, bannerRequest]).then(async ([productResponse, bannerResponse]) => {
      if (!productResponse) return;
      const productPayload = await productResponse.json();
      if (!productResponse.ok || !productPayload.success) throw new Error(productPayload.errorCode || "CATALOG_UNAVAILABLE");
      setProducts(productPayload.products || []);
      if (bannerResponse) {
        const bannerPayload = await bannerResponse.json();
        if (bannerResponse.ok && bannerPayload.success) setBanners(bannerPayload.banners || []);
      }
      setError("");
      setLoading(false);
    }).catch((reason) => {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      setLoading(false); setError(copy.errorGeneric);
    });
    return () => controller.abort();
  }, [locale, version, copy.errorGeneric, initialLocale, initialProductsLoaded, initialBannersLoaded, needsBanners, needsCatalog, needsProducts]);

  useEffect(() => {
    if (heroBanners.length < 2) return;
    const timer = window.setInterval(() => setBannerIndex((value) => (value + 1) % heroBanners.length), 5000);
    return () => window.clearInterval(timer);
  }, [heroBanners.length]);
  useEffect(() => {
    const refreshAccount = async () => {
      try {
        const response = await fetch("/api/store/auth/me", {cache: "no-store"});
        const payload = await response.json();
        setHeaderAccount(response.ok ? payload.account || null : null);
      } catch {
        setHeaderAccount(null);
      }
    };
    const listener = () => { void refreshAccount(); };
    if (!accountRefreshStarted.current && initialHasAuthSession) {
      accountRefreshStarted.current = true;
      void refreshAccount();
    }
    window.addEventListener(AUTH_EVENT, listener);
    return () => window.removeEventListener(AUTH_EVENT, listener);
  }, [initialHasAuthSession]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 2600); return () => window.clearTimeout(timer); }, [toast]);

  const catalogProducts = useMemo(() => collapseProductGroups(products), [products]);
  const categories = useMemo(() => ["all", ...Array.from(new Set(catalogProducts.map((item) => item.category))).filter(Boolean)], [catalogProducts]);
  const selectedProduct = useMemo(() => products.find((item) => item.id === productId) || null, [productId, products]);
  const cartProduct = useMemo(() => products.find((item) => item.id === cart?.productId) || null, [cart, products]);
  const visibleProducts = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(locale);
    return catalogProducts.filter((item) => {
      const matchCategory = category === "all" || item.category === category;
      const matchQuery = !needle || `${item.name} ${item.description} ${item.category}`.toLocaleLowerCase(locale).includes(needle);
      const matchFilter = initialFilter === "featured" ? item.featured : initialFilter === "best" ? item.bestSeller : initialFilter === "new" ? Boolean(item.badge) : true;
      return matchCategory && matchQuery && matchFilter;
    });
  }, [catalogProducts, category, initialFilter, locale, query]);
  const featured = useMemo(() => catalogProducts.filter((item) => item.featured).slice(0, 6), [catalogProducts]);
  const best = useMemo(() => catalogProducts.filter((item) => item.bestSeller).sort((left, right) => (left.bestSellerRank || 99) - (right.bestSellerRank || 99)).slice(0, 6), [catalogProducts]);

  function saveCart(next: CartState | null) {
    if (next) window.localStorage.setItem(CART_KEY, JSON.stringify(next)); else window.localStorage.removeItem(CART_KEY);
    window.dispatchEvent(new Event(STORE_EVENT));
  }
  function addToCart(product: Product, quantity = 1) { saveCart({productId: product.id, quantity: product.quantityFixed || Math.max(1, Math.min(100, quantity))}); setToast(copy.cartAdded); }
  function buy(product: Product, quantity?: number) { if (quantity) addToCart(product, quantity); router.push(`/checkout?product=${encodeURIComponent(product.id)}${quantity ? `&quantity=${quantity}` : ""}`); }
  function submitSearch(event: FormEvent<HTMLFormElement>) { event.preventDefault(); router.push(searchHref(query)); }

  const refreshOrder = useCallback(async (code: string, silent = false) => {
    if (!silent) {
      setOrder(null);
      setOrderLoading(true);
    }
    try {
      const response = await fetch(`/api/store/orders/${encodeURIComponent(code)}`, {cache: "no-store"});
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.errorCode || "ORDER_ACCESS_DENIED");
      setOrder(payload.order); setOrderError(""); setOrderLoading(false);
    } catch (reason) {
      setOrderLoading(false);
      if (!silent) setOrderError(errorText(reason instanceof Error ? reason.message : "", copy));
    }
  }, [copy]);

  useEffect(() => {
    if (mode !== "order" || !orderCode) return;
    const timer = window.setTimeout(() => void refreshOrder(orderCode), 0);
    return () => window.clearTimeout(timer);
  }, [mode, orderCode, refreshOrder]);
  useEffect(() => {
    if (mode !== "order" || !order || TERMINAL.has(order.status)) return;
    const timer = window.setInterval(() => void refreshOrder(order.publicCode, true), 2500); return () => window.clearInterval(timer);
  }, [mode, order, refreshOrder]);

  function retryCatalog() {
    setLoading(true);
    setError("");
    setVersion((value) => value + 1);
  }
  function changeLocale(next: Locale) {
    if (next === locale) return;
    setError("");
    window.localStorage.setItem(LOCALE_KEY, next);
    document.cookie = `${LOCALE_COOKIE}=${encodeURIComponent(next)}; Path=/; Max-Age=31536000; SameSite=Lax`;
    window.dispatchEvent(new Event(STORE_EVENT));
  }
  async function logoutFromHeader() {
    await fetch("/api/store/auth/logout", {method: "POST"});
    setHeaderAccount(null);
    window.dispatchEvent(new Event(AUTH_EVENT));
    router.push("/");
  }

  const header = <><MobileMenu copy={copy} account={headerAccount} locale={locale} onLocaleChange={changeLocale} />
    <a className="skip-link" href="#main-content">{copy.catalog}</a>
    <div className="utility-bar"><div className="shell utility-inner"><span><ShieldCheck size={15} /> {copy.utilityTrust}</span><nav aria-label={copy.utilityNav}><a href="#support"><Headphones size={15} /> {copy.support}</a></nav></div></div>
     <header className="site-header"><div className="shell header-primary"><Link className="brand" href="/" aria-label={copy.brand}><strong>{copy.brand}</strong></Link><form className="header-search search-field" onSubmit={submitSearch}><Search size={19} /><label className="sr-only" htmlFor={`header-search-${mode}`}>{copy.search}</label><input id={`header-search-${mode}`} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={copy.searchPlaceholder} /></form><div className="header-actions">{headerAccount ? <details className="account-dropdown"><summary className="header-icon-button signed-in" title={copy.accountHint}><UserRound size={19} /><span>{headerAccount.name}</span><ChevronDown size={15} /></summary><div className="account-dropdown-panel"><div className="account-dropdown-identity"><strong>{headerAccount.name}</strong><small>{headerAccount.email}</small></div><Link href="/user/profile"><UserRound size={17} />{copy.manageAccount}</Link><Link href="/user/profile?tab=orders"><ShoppingCart size={17} />{copy.orderHistory}</Link><Link href="/user/profile?tab=transactions"><ReceiptText size={17} />{copy.transactionHistory}</Link><button type="button" onClick={() => void logoutFromHeader()}><X size={17} />{copy.signOut}</button></div></details> : <Link className="header-icon-button" href="/account" title={copy.accountHint}><UserRound size={19} /><span>{copy.accountAction}</span></Link>}<Link className="header-icon-button cart-button" href="/cart"><ShoppingCart size={19} /><span>{copy.cart}</span><b>{cart?.quantity || 0}</b></Link><select aria-label="Language" value={locale} onChange={(event) => changeLocale(event.target.value as Locale)}>{LOCALES.map((item) => <option key={item} value={item}>{localeNames[item]}</option>)}</select></div></div><div className="shell nav-row"><nav aria-label={copy.primaryNav}><Link href="/search?filter=featured"><Sparkles size={16} /> {copy.featured}</Link><Link href="/search?filter=best"><Flame size={16} /> {copy.bestSellers}</Link><Link href="/search?filter=new"><Tag size={16} /> {copy.promotions}</Link><Link href="/order/lookup"><RotateCw size={16} /> {copy.lookup}</Link></nav><a className="nav-support" href={SUPPORT_URL} target="_blank" rel="noreferrer"><Headphones size={16} /> {copy.openSupport}</a></div></header>
  </>;

  let content: ReactNode = null;
  if (mode === "home") content = <HomeView products={catalogProducts} featured={featured} best={best} banners={banners} bannerIndex={bannerIndex} loading={loading} error={error} locale={locale} copy={copy} onPrev={() => setBannerIndex((bannerIndex - 1 + heroBanners.length) % heroBanners.length)} onNext={() => setBannerIndex((bannerIndex + 1) % heroBanners.length)} onSelect={setBannerIndex} onBuy={buy} onAdd={addToCart} onRetry={retryCatalog} />;
  if (mode === "search") content = <SearchView products={visibleProducts} categories={categories} category={category} query={query} loading={loading} error={error} locale={locale} copy={copy} onQuery={setQuery} onSubmit={submitSearch} onBuy={buy} onAdd={addToCart} onRetry={retryCatalog} />;
  if (mode === "product") content = <ProductView key={productId || "missing"} product={selectedProduct} products={products} loading={loading} locale={locale} copy={copy} onBuy={buy} onAdd={addToCart} />;
  if (mode === "cart") content = <CartView product={cartProduct} cart={cart} loading={loading} locale={locale} copy={copy} onQuantity={(quantity) => cartProduct && saveCart({productId: cartProduct.id, quantity})} onRemove={() => saveCart(null)} onCheckout={() => cartProduct && buy(cartProduct, cart?.quantity || 1)} />;
  if (mode === "checkout") content = <CheckoutView product={selectedProduct || cartProduct} quantity={cartProduct?.id === productId ? cart?.quantity : initialQuantity} locale={locale} copy={copy} onCreated={(created: Order) => {saveCart(null); router.replace(`/order/${encodeURIComponent(created.publicCode)}`);}} />;
  if (mode === "lookup") content = <LookupView copy={copy} onFound={(code: string) => router.push(`/order/${encodeURIComponent(code)}`)} />;
  if (mode === "account") content = <AccountView copy={copy} locale={locale} />;
  if (mode === "profile") content = <ProfileView copy={copy} locale={locale} tab={profileTab} />;
  if (mode === "order") content = <OrderView order={order} loading={orderLoading} error={orderError} locale={locale} copy={copy} onRefresh={() => order && void refreshOrder(order.publicCode)} onCancel={async () => {if (!order) return; const response = await fetch(`/api/store/orders/${encodeURIComponent(order.publicCode)}`, {method: "POST"}); const payload = await response.json(); if (!response.ok || !payload.success) throw new Error(payload.errorCode || "ORDER_CANCEL_FAILED"); setOrder(payload.order);}} onToast={setToast} />;

  return <>{header}{content}<footer id="support"><div className="shell footer-grid"><div className="footer-brand"><div><strong>{copy.brand}</strong><p>{copy.footerText}</p></div></div><a href={SUPPORT_URL} target="_blank" rel="noreferrer"><Headphones size={17} /> {copy.openSupport}</a><span>© 2026 Shop Premium</span></div></footer><AskAiWidget locale={locale} product={selectedProduct} /><div className={toast ? "toast show" : "toast"} role="status" aria-live="polite">{toast}</div></>;
}

type AiRecommendation = {productId: string; name: string; price: number; duration?: string; warranty?: string; reason?: string; recommendationType?: "base" | "primary" | "upgrade"};
type AiQuickPrompt = {label: string; question: string};
type AiMessage = {role: "assistant" | "user"; text: string; recommendations?: AiRecommendation[]; retryQuestion?: string; quickPrompts?: AiQuickPrompt[]; run?: AdvisorRun};

function AskAiWidget({locale, product}: {locale: Locale; product: Product | null}) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const chatController = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<AdvisorRun | null>(null);
  useEffect(() => () => chatController.current?.abort(), []);
  const labels = locale === "vi"
    ? {title: "Hỏi AI", assistant: "Trợ lý chọn sản phẩm", intro: "Xin chào! Bạn đang cần tìm sản phẩm cho lĩnh vực nào? Mình sẽ hỏi thêm ngân sách và thời hạn để tư vấn đúng hơn.", quickPrompts: [{label: "Thiết kế", question: "Mình cần công cụ thiết kế, tư vấn giúp mình."}, {label: "AI & nội dung", question: "Mình cần công cụ AI để viết nội dung, tư vấn giúp mình."}, {label: "Code", question: "Mình cần công cụ AI hỗ trợ lập trình, tư vấn giúp mình."}, {label: "Dựng video", question: "Mình cần công cụ dựng video, tư vấn giúp mình."}, {label: "Văn phòng", question: "Mình cần công cụ văn phòng, tư vấn giúp mình."}, {label: "Giải trí", question: "Mình cần gói giải trí, tư vấn giúp mình."}], placeholder: "Ví dụ: cần gói dựng video dưới 100k", send: "Gửi câu hỏi", close: "Đóng trợ lý", retry: "Thử lại", error: "Chưa kết nối được với trợ lý. Bạn có thể thử lại ngay."}
    : {title: "Ask AI", assistant: "Shopping assistant", intro: "Hi! What kind of product are you looking for? I will ask about budget and duration to find a better match.", quickPrompts: [{label: "Design", question: "I need a design tool. Please help me choose."}, {label: "AI & content", question: "I need an AI tool for content. Please help me choose."}, {label: "Coding tools", question: "I need an AI coding tool. Please help me choose."}, {label: "Video", question: "I need a video editing tool. Please help me choose."}, {label: "Office", question: "I need an office tool. Please help me choose."}, {label: "Entertainment", question: "I need an entertainment plan. Please help me choose."}], placeholder: "Example: a video plan under 100k", send: "Send question", close: "Close assistant", retry: "Try again", error: "The assistant is unavailable. You can try again now."};
  const [messages, setMessages] = useState<AiMessage[]>([{role: "assistant", text: labels.intro, quickPrompts: labels.quickPrompts}]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  useEffect(() => {
    messagesRef.current?.scrollTo({top: messagesRef.current.scrollHeight, behavior: "smooth"});
  }, [messages, loading, progress]);

  async function ask(text: string, retry = false) {
    if (!text || loading || chatController.current) return;
    const controller = new AbortController();
    chatController.current = controller;
    const previous = retry ? messages.slice(0, -2) : messages;
    const history = previous.filter((message) => !message.retryQuestion).slice(-20).map((message) => ({role: message.role, content: message.text}));
    setMessages([...previous, {role: "user", text}]);
    // This timestamp is created by a submit/retry event, never during render.
    // eslint-disable-next-line react-hooks/purity
    let run: AdvisorRun = {startedAt: Date.now(), steps: []};
    setProgress(run);
    setQuestion("");
    setLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {"Content-Type": "application/json", Accept: "application/x-ndjson"},
        body: JSON.stringify({question: text, productId: product?.id || null, history}),
        signal: controller.signal,
      });
      type ChatPayload = {success: boolean; answer?: string; recommendations?: AiRecommendation[]; errorCode?: string};
      const payload: ChatPayload = response.ok && response.headers.get("content-type")?.includes("application/x-ndjson")
        ? await readAdvisorStream<ChatPayload>(response, (step) => {
          run = {...run, steps: [...run.steps.filter((item) => item.stage !== step.stage), step]};
          setProgress(run);
        })
        : await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.errorCode || "CHAT_UNAVAILABLE");
      setMessages((current) => [...current, {role: "assistant", text: String(payload.answer), recommendations: payload.recommendations || [], run: {...run, finishedAt: Date.now()}}]);
    } catch (reason) {
      if (controller.signal.aborted) return;
      const code = reason instanceof Error ? reason.message : "";
      const error = code === "AI_CHAT_INVALID_RESPONSE"
        ? (locale === "vi" ? "Câu trả lời của AI chưa đạt kiểm tra dữ kiện sản phẩm nên chưa được gửi. Bạn có thể thử lại." : "The AI answer did not pass the product fact check. Please try again.")
        : code === "AI_CHAT_CIRCUIT_OPEN"
          ? (locale === "vi" ? "Trợ lý đang bận hoặc tạm gián đoạn. Bạn thử lại sau một lát nhé." : "The assistant is busy or temporarily unavailable. Please retry shortly.")
          : labels.error;
      setMessages((current) => [...current, {role: "assistant", text: error, retryQuestion: text, run: {...run, finishedAt: Date.now(), failed: true}}]);
    } finally {
      chatController.current = null;
      setLoading(false);
      setProgress(null);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(question.trim());
  }

  return <div className={open ? "ask-ai open" : "ask-ai"}>{!open ? <button className="ask-ai-trigger" type="button" aria-expanded="false" aria-controls="ask-ai-panel" onClick={() => setOpen(true)}><Sparkles size={19} /><span>{labels.title}</span></button> : null}{open ? <section className="ask-ai-panel" id="ask-ai-panel" aria-label={labels.title}><header><span><Sparkles size={18} /></span><div><strong>{labels.title}</strong><small>{labels.assistant}</small></div><button type="button" aria-label={labels.close} onClick={() => setOpen(false)}><X size={19} /></button></header><div ref={messagesRef} className="ask-ai-messages" aria-live="polite">{messages.map((message, index) => <div className={`ask-ai-message ${message.role}`} key={`${message.role}-${index}`}><>{message.run ? <AdvisorProgressView run={message.run} vietnamese={locale === "vi"} /> : null}</><p>{message.text}</p>{message.quickPrompts?.length ? <div className="ask-ai-quick-prompts" aria-label={locale === "vi" ? "Chọn lĩnh vực" : "Choose a category"}>{message.quickPrompts.map((prompt) => <button type="button" key={prompt.label} onClick={() => void ask(prompt.question)} disabled={loading}>{prompt.label}</button>)}</div> : null}{message.recommendations?.length ? <div className="ask-ai-products">{message.recommendations.map((item) => <Link href={productHref(item.productId)} key={item.productId} onClick={() => setOpen(false)}><span>{item.recommendationType === "upgrade" ? <em>{locale === "vi" ? "Nâng gói" : "Upgrade"}</em> : null}<strong>{item.name}</strong><small>{item.reason || item.duration || item.warranty || ""}</small></span><b>{money(item.price, locale)}</b><ArrowRight size={15} /></Link>)}</div> : null}{message.retryQuestion ? <button className="ask-ai-retry" type="button" disabled={loading || index !== messages.length - 1} onClick={() => void ask(message.retryQuestion || "", true)}>{labels.retry}<RotateCw size={14} /></button> : null}</div>)}{loading && progress ? <div className="ask-ai-message assistant"><AdvisorProgressView run={progress} vietnamese={locale === "vi"} /></div> : null}</div><form onSubmit={submit}><label className="sr-only" htmlFor="ask-ai-question">{labels.placeholder}</label><input ref={inputRef} id="ask-ai-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={labels.placeholder} maxLength={300} autoComplete="off" /><button type="submit" disabled={!question.trim() || loading} aria-label={labels.send}><ArrowRight size={18} /></button></form></section> : null}</div>;
}

function HomeView({products, featured, best, banners, bannerIndex, loading, error, locale, copy, onPrev, onNext, onSelect, onBuy, onAdd, onRetry}: HomeViewProps) {
  const heroBanners = banners.filter((banner) => (banner.placement || "hero") === "hero");
  const promoBanners = new Map<string, Banner>();
  banners.forEach((banner) => {
    if (banner.placement?.startsWith("promo_") && !promoBanners.has(banner.placement)) promoBanners.set(banner.placement, banner);
  });
  const displayBannerIndex = heroBanners.length ? bannerIndex % heroBanners.length : 0;
  const active = heroBanners[displayBannerIndex] as Banner | undefined;
  const homeCategories = HOME_CATEGORY_KEYS.map((key) => products.find((product) => product.category.trim().toLowerCase() === key)).filter((product, index, items) => product && items.findIndex((item) => item?.category === product.category) === index) as Product[];
  const groups = [{id: "featured", title: copy.featured, detail: copy.featuredDetail, icon: <Sparkles />, items: featured.slice(0, 6), href: "/search?filter=featured"}, {id: "bestsellers", title: copy.bestSellers, detail: copy.bestSellersDetail, icon: <Flame />, items: best.slice(0, 6), href: "/search?filter=best"}].filter((group) => group.items.length > 0);
  return <main id="main-content"><div className="shell"><section className="banner-showcase"><HomeCategoryPanel categories={homeCategories} copy={copy} /><div className="hero-slider">{active ? <Link className="hero-slide" href={active.productId ? productHref(active.productId) : "/search"} aria-label={active.imageAlt || active.title}>{active.imageUrl ? <Image className="hero-image" src={active.imageUrl} alt={active.imageAlt || active.title} fill priority sizes="(max-width: 780px) 100vw, 70vw" /> : <div className="hero-upload-placeholder" aria-hidden="true"><span className="hero-placeholder-mark" /></div>}</Link> : <div className="hero-slide hero-empty" aria-label={copy.heroFallback}><span className="hero-placeholder-mark" /></div>}{heroBanners.length > 1 ? <><button className="hero-control prev" type="button" aria-label={copy.previousBanner} onClick={onPrev}><ChevronLeft size={20} /></button><button className="hero-control next" type="button" aria-label={copy.nextBanner} onClick={onNext}><ChevronRight size={20} /></button><div className="hero-dots">{heroBanners.map((banner: Banner, index: number) => <button key={banner.id} className={index === displayBannerIndex ? "active" : ""} type="button" aria-label={banner.title} onClick={() => onSelect(index)} />)}</div></> : null}</div><div className="promo-side">{["promo_1", "promo_2"].map((slot) => <BannerTile key={slot} banner={promoBanners.get(slot)} />)}</div><div className="promo-grid">{["promo_3", "promo_4", "promo_5", "promo_6"].map((slot) => <BannerTile key={slot} banner={promoBanners.get(slot)} />)}</div></section><section className="quick-benefits"><Benefit icon={<Zap />} title={copy.benefitFast} detail={copy.benefitFastDetail} /><Benefit icon={<ShieldCheck />} title={copy.benefitSafe} detail={copy.benefitSafeDetail} /><Benefit icon={<BadgeCheck />} title={copy.benefitWarranty} detail={copy.benefitWarrantyDetail} /><Benefit icon={<Headphones />} title={copy.benefitSupport} detail={copy.benefitSupportDetail} /></section>{groups.map((group) => <section className="store-section" id={group.id} key={group.id}><SectionHeading icon={group.icon} title={group.title} detail={group.detail} href={group.href} action={copy.viewAll} />{loading ? <ProductSkeletonGrid /> : <ProductGrid products={group.items} locale={locale} onBuy={onBuy} onAdd={onAdd} rail />}</section>)}<section className="store-section"><SectionHeading icon={<Grid2X2 />} title={copy.catalog} detail={copy.catalogDetail} href="/search" action={copy.viewAll} />{error ? <div className="state-message error-state" role="alert"><AlertCircle size={18} />{error}<button type="button" onClick={onRetry}>{copy.refresh}</button></div> : loading ? <ProductSkeletonGrid /> : <ProductGrid products={products.slice(0, 6)} locale={locale} onBuy={onBuy} onAdd={onAdd} rail />}</section></div></main>;
}

function HomeCategoryPanel({categories, copy}: {categories: Product[]; copy: StoreCopy}) {
  return <aside className="home-category-panel category-panel" aria-label={copy.catalogMenu}><div className="category-panel-head"><Grid2X2 size={17} /><strong>{copy.catalogMenu}</strong></div><div className="category-panel-list">{categories.map((product) => <Link href={searchHref("", product.category)} key={product.category}><span className="category-dot"><Zap size={14} /></span><span>{categoryName(product.category, copy)}</span><ArrowRight size={15} /></Link>)}</div><Link className="category-all" href="/search"><span>{copy.viewAll}</span><ArrowRight size={15} /></Link></aside>;
}

function BannerTile({banner}: {banner?: Banner}) {
  if (!banner?.imageUrl) return null;
  return <Link className="promo-tile" href={banner.productId ? productHref(banner.productId) : "/search"} aria-label={banner.imageAlt || banner.title}><Image src={banner.imageUrl} alt={banner.imageAlt || banner.title} fill loading="lazy" sizes="(max-width: 780px) 50vw, 25vw" /></Link>;
}

function SearchView({products, categories, category, query, loading, error, locale, copy, onQuery, onSubmit, onBuy, onAdd, onRetry}: SearchViewProps) {
  return <main id="main-content" className="route-main"><div className="shell"><Breadcrumbs copy={copy} current={copy.searchResults} /><div className="route-heading"><div><p className="route-kicker"><Search size={15} /> {copy.catalogMenu}</p><h1>{copy.searchResults}</h1><p>{query ? `${copy.searchFor}: “${query}”` : copy.catalogDetail}</p></div><span className="result-count">{loading ? "…" : products.length} {copy.productsLabel}</span></div><div className="route-toolbar"><form className="route-search search-field" onSubmit={onSubmit}><Search size={18} /><label className="sr-only" htmlFor="route-search">{copy.search}</label><input id="route-search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder={copy.searchPlaceholder} /><button type="submit" aria-label={copy.search}><ArrowRight size={17} /></button></form><div className="category-list">{categories.map((item: string) => <Link key={item} className={category === item ? "category-chip selected" : "category-chip"} href={searchHref(query, item)}>{categoryName(item, copy)}</Link>)}</div></div>{error ? <div className="state-message error-state"><AlertCircle size={18} />{error}<button type="button" onClick={onRetry}>{copy.refresh}</button></div> : loading ? <ProductSkeletonGrid /> : products.length ? <ProductGrid products={products} locale={locale} onBuy={onBuy} onAdd={onAdd} /> : <div className="state-message"><Search size={18} />{copy.noProducts}</div>}</div></main>;
}

function ProductView({product, products, loading, locale, copy, onBuy, onAdd}: ProductViewProps) {
  const [variantId, setVariantId] = useState(product?.id || "");
  if (loading) return <main id="main-content" className="route-main"><div className="shell"><ProductDetailSkeleton /></div></main>;
  if (!product) return <main id="main-content" className="route-main"><div className="shell"><EmptyRoute icon={<AlertCircle size={28} />} title={copy.productNotFound} detail={copy.productNotFoundHint} href="/search" label={copy.backToProducts} /></div></main>;
  const variant = products.find((item) => item.id === variantId);
  const selected = variant && (variant.id === product.id || Boolean(product.groupId && variant.groupId === product.groupId)) ? variant : product;
  const related = products.filter((item) => item.id !== selected.id && item.category === selected.category && (!selected.groupId || item.groupId !== selected.groupId)).slice(0, 4);
  const discount = discountPercent(selected);
  const available = selected.stockKnown === false || typeof selected.stock !== "number"
    ? selected.availability !== "out_of_stock"
    : selected.stock > 0;
  const faq = selected.faq || [];
  return (
    <main id="main-content" className="route-main product-route">
      <div className="shell">
        <Breadcrumbs copy={copy} current={selected.name} />
        <section className="product-detail">
          <div className="detail-visual"><ProductVisual product={selected} large /></div>
          <div className="detail-copy">
            <p className="detail-type">{copy.product}</p>
            <h1>{selected.name}</h1>
            <dl className="detail-summary">
              <div><dt>{copy.availability}</dt><dd className={`detail-stock ${available ? "in-stock" : "out-of-stock"}`}>{stockLabel(selected, copy)}</dd></div>
              <div><dt>{copy.soldCount}</dt><dd className="detail-sold">{countNumber(selected.soldCount || 0, locale)}</dd></div>
              <div><dt>{copy.productCategories}</dt><dd>{categoryName(selected.category, copy)}</dd></div>
              {selected.warranty ? <div><dt>{copy.warranty}</dt><dd>{selected.warranty}</dd></div> : null}
            </dl>
            <div className="detail-price">
              <span className="price-label">{copy.salePrice}</span>
              <strong>{money(selected.price, locale)}</strong>
              {selected.originalPrice && selected.originalPrice > selected.price ? (
                <span className="original-price">
                  <s>{money(selected.originalPrice, locale)}</s>
                  {discount ? <b>{replaceCopy(copy.discount, {percent: discount})}</b> : null}
                </span>
              ) : null}
            </div>
            {selected.variants && selected.variants.length > 1 ? (
              <fieldset className="variant-picker">
                <legend>{copy.selectVariant}</legend>
                <div className="variant-options">
                  {selected.variants.map((variant) => {
                    const variantAvailable = variant.stockKnown === false || typeof variant.stock !== "number"
                      ? variant.availability !== "out_of_stock"
                      : variant.stock > 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        className={`${variant.id === selected.id ? "variant-option selected" : "variant-option"}${variantAvailable ? "" : " unavailable"}`}
                        aria-pressed={variant.id === selected.id}
                        onClick={() => setVariantId(variant.id)}
                      >
                        <span>{variant.label}</span>
                        <small>{money(variant.price, locale)} · {variantStockLabel(variant, copy)}</small>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}
            <div className="detail-actions">
              <button className="primary-button" type="button" disabled={!available} onClick={() => onBuy(selected)}><CreditCard size={17} />{available ? copy.buyNow : copy.outOfStock}</button>
              <button className="secondary-button" type="button" disabled={!available} onClick={() => onAdd(selected)}><ShoppingCart size={17} />{copy.addToCart}</button>
            </div>
          </div>
        </section>
        <section className="detail-content">
          <article className="detail-content-section">
            <h2>{copy.productDetails}</h2>
            <div className="detail-section-body"><div className="detail-rich-text">{selected.details || selected.description}</div></div>
          </article>
          <article className="detail-content-section">
            <h2>{copy.warrantyPolicy}</h2>
            <div className="detail-section-body"><div className="detail-rich-text">{[selected.warranty, selected.warrantyPolicy ?? selected.policy].filter((value, index, values) => value && values.indexOf(value) === index).join("\n\n") || copy.warrantyDetail}</div></div>
          </article>
          {selected.warrantyPolicy !== undefined && selected.policy ? <article className="detail-content-section">
            <h2>{copy.usageConditions}</h2>
            <div className="detail-section-body"><div className="detail-rich-text">{selected.policy}</div></div>
          </article> : null}
          <article className="detail-content-section">
            <h2>{copy.faq}</h2>
            <div className="detail-section-body">
              {faq.length ? (
                <div className="faq-list">
                  {faq.map((item, index) => <article className="faq-item" key={`${item.question}-${index}`}><h3>{index + 1}. {item.question}</h3><p>{item.answer}</p></article>)}
                </div>
              ) : <p className="detail-empty">{copy.noFaq}</p>}
            </div>
          </article>
        </section>
        {related.length ? <section className="store-section"><SectionHeading icon={<Sparkles />} title={copy.relatedProducts} detail={copy.relatedProductsDetail} /> <ProductGrid products={related} locale={locale} onBuy={onBuy} onAdd={onAdd} /></section> : null}
      </div>
    </main>
  );
}

function CartView({product, cart, loading, locale, copy, onQuantity, onRemove, onCheckout}: CartViewProps) {
  return <main id="main-content" className="route-main"><div className="shell"><Breadcrumbs copy={copy} current={copy.cart} /><div className="route-heading"><div><p className="route-kicker"><ShoppingCart size={15} />{copy.cart}</p><h1>{copy.cartTitle}</h1><p>{copy.cartHint}</p></div><span className="result-count">{cart?.quantity || 0} {copy.itemsLabel}</span></div>{loading ? <ProductDetailSkeleton /> : !product || !cart ? <EmptyRoute icon={<ShoppingCart size={34} />} title={copy.emptyCart} detail={copy.emptyCartHint} href="/search" label={copy.findProducts} /> : <section className="cart-layout"><article className="cart-line"><Link href={productHref(product.id)}><ProductVisual product={product} /></Link><div className="cart-line-copy"><Link href={productHref(product.id)}><h2>{product.name}</h2></Link><p>{product.description}</p><div className="product-facts">{product.duration ? <span><Clock3 size={14} />{product.duration}</span> : null}{product.warranty ? <span><ShieldCheck size={14} />{product.warranty}</span> : null}</div><button className="text-button danger-text" type="button" onClick={onRemove}><X size={15} />{copy.remove}</button></div><div className="cart-line-controls"><label><span>{copy.quantity}</span><input type="number" min={1} max={100} disabled={Boolean(product.quantityFixed)} value={cart.quantity} onChange={(event) => onQuantity(Math.max(1, Math.min(100, Number(event.target.value) || 1)))} /></label><strong>{money(product.price * cart.quantity, locale)}</strong></div></article><aside className="cart-summary"><h2>{copy.orderSummary}</h2><dl><div><dt>{copy.product}</dt><dd>{product.name}</dd></div><div><dt>{copy.quantity}</dt><dd>{cart.quantity}</dd></div><div className="summary-total"><dt>{copy.amount}</dt><dd>{money(product.price * cart.quantity, locale)}</dd></div></dl><p><LockKeyhole size={15} />{copy.secureNote}</p><button className="primary-button full-button" type="button" disabled={product.availability === "out_of_stock"} onClick={onCheckout}>{copy.continueCheckout}<ArrowRight size={17} /></button><Link className="secondary-button full-button" href={productHref(product.id)}>{copy.backToProduct}</Link></aside></section>}</div></main>;
}

function CheckoutView({product, quantity, locale, copy, onCreated}: CheckoutViewProps) {
  if (!product) return <main id="main-content" className="route-main"><div className="shell"><EmptyRoute icon={<ShoppingCart size={28} />} title={copy.checkoutNoProduct} detail="" href="/search" label={copy.findProducts} /></div></main>;
  return <main id="main-content" className="route-main"><div className="shell"><Breadcrumbs copy={copy} current={copy.checkoutTitle} /><CheckoutForm product={product} initialQuantity={quantity} locale={locale} copy={copy} onCreated={onCreated} /></div></main>;
}

function LookupView({copy, onFound}: LookupViewProps) { return <main id="main-content" className="route-main"><div className="shell narrow-route"><Breadcrumbs copy={copy} current={copy.lookup} /><LookupForm copy={copy} onFound={onFound} /></div></main>; }

function AccountView({copy, locale}: AccountViewProps) {
  const [account, setAccount] = useState<Account | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAccount = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/store/auth/me", {cache: "no-store"});
      const payload = await response.json();
      setAccount(payload.account || null);
    } catch {
      setAccount(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadAccount(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAccount]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (mode === "register" && password !== confirmPassword) {
      setError(copy.accountPasswordMismatch);
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(`/api/store/auth/${mode}`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({name, email, password}),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.errorCode || "ACCOUNT_AUTH_FAILED");
      setAccount(payload.account || null);
      setPassword("");
      setConfirmPassword("");
      setNotice(mode === "register" ? copy.accountCreated : copy.accountWelcome);
      window.dispatchEvent(new Event(AUTH_EVENT));
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      const messages: Record<string, string> = {
        ACCOUNT_EXISTS: copy.accountExists,
        ACCOUNT_EMAIL_INVALID: copy.accountInvalidEmail,
        ACCOUNT_PASSWORD_INVALID: copy.accountPasswordRule,
        ACCOUNT_NAME_INVALID: copy.accountInvalidName,
        ACCOUNT_INVALID: copy.accountInvalidCredentials,
        ACCOUNT_LOGIN_FAILED: copy.accountInvalidCredentials,
        AUTH_UNAVAILABLE: copy.accountUnavailable,
      };
      setError(messages[code] || copy.accountGenericError);
    } finally {
      setSubmitting(false);
    }
  }

  async function logout() {
    setSubmitting(true);
    try {
      await fetch("/api/store/auth/logout", {method: "POST"});
      setAccount(null);
      setNotice(copy.accountLoggedOut);
      window.dispatchEvent(new Event(AUTH_EVENT));
    } finally {
      setSubmitting(false);
    }
  }

  const orders = account?.orders?.length
    ? account.orders
    : (account?.orderCodes || []).map((publicCode): AccountOrder => ({publicCode, status: "", productName: "", amount: 0, currency: "VND"}));
  return <main id="main-content" className="route-main"><div className="shell narrow-route"><Breadcrumbs copy={copy} current={copy.accountTitle} />{loading ? <div className="state-message"><RotateCw size={18} />{copy.loadingAccount}</div> : account ? <section className="account-page"><div className="account-page-head"><div><p className="route-kicker"><UserRound size={15} />{copy.accountTitle}</p><h1>{copy.accountWelcomeName.replace("{name}", account.name)}</h1><p>{account.email}</p></div><button type="button" className="secondary-button" onClick={() => void logout()} disabled={submitting}><X size={16} />{copy.signOut}</button></div><div className="account-actions"><Link className="primary-button" href="/order/lookup"><RotateCw size={16} />{copy.lookup}</Link><Link className="secondary-button" href="/search"><ArrowLeft size={16} />{copy.continueShopping}</Link></div>{orders.length ? <div className="account-orders"><h2>{copy.accountOrders}</h2>{orders.map((order) => <Link key={order.publicCode} href={`/order/${encodeURIComponent(order.publicCode)}`} className="account-order-row"><span><strong>{order.publicCode}</strong>{order.productName ? <small>{order.productName}{order.createdAt ? ` · ${formatAccountDate(order.createdAt, locale)}` : ""}</small> : null}</span><span className="account-order-meta">{order.amount ? <b>{money(order.amount, locale)}</b> : null}<em className={`account-order-status status-${order.status || "unknown"}`}>{accountOrderStatus(order.status, copy)}</em><ArrowRight size={16} /></span></Link>)}</div> : <div className="account-empty"><PackageCheck size={24} /><p>{copy.accountNoOrders}</p></div>}{notice ? <p className="form-success" role="status"><Check size={16} />{notice}</p> : null}</section> : <section className="account-page"><div className="account-page-head"><div><p className="route-kicker"><UserRound size={15} />{copy.accountTitle}</p><h1>{mode === "login" ? copy.accountLoginTitle : copy.accountRegisterTitle}</h1><p>{copy.accountIntro}</p></div></div><div className="account-tabs" role="tablist" aria-label={copy.accountTitle}><button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => {setMode("login"); setError("");}}>{copy.signIn}</button><button type="button" role="tab" aria-selected={mode === "register"} className={mode === "register" ? "active" : ""} onClick={() => {setMode("register"); setError("");}}>{copy.register}</button></div><form className="account-form" onSubmit={submit}>{mode === "register" ? <label><span>{copy.fullName}</span><input required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" /></label> : null}<label><span>{copy.accountEmail}</span><input required type="email" maxLength={200} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></label><label><span>{copy.password}</span><input required type="password" minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} /><small>{copy.accountPasswordRule}</small></label>{mode === "register" ? <label><span>{copy.confirmPassword}</span><input required type="password" minLength={8} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" /></label> : null}{error ? <p className="form-error" role="alert"><AlertCircle size={17} />{error}</p> : null}{notice ? <p className="form-success" role="status"><Check size={16} />{notice}</p> : null}<button className="primary-button full-button" type="submit" disabled={submitting}>{submitting ? copy.creating : mode === "login" ? copy.signIn : copy.accountCreate}<ArrowRight size={17} /></button></form></section>}</div></main>;
}

function ProfileView({copy, locale, tab}: ProfileViewProps) {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [orderQuery, setOrderQuery] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityError, setSecurityError] = useState("");
  const [securityNotice, setSecurityNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/store/auth/me", {cache: "no-store", signal: controller.signal})
      .then(async (response) => ({ok: response.ok, payload: await response.json()}))
      .then(({ok, payload}) => setAccount(ok ? payload.account || null : null))
      .catch((reason) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) setAccount(null);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  async function logout() {
    await fetch("/api/store/auth/logout", {method: "POST"});
    window.dispatchEvent(new Event(AUTH_EVENT));
    router.push("/");
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSecurityError("");
    setSecurityNotice("");
    if (newPassword !== confirmPassword) return setSecurityError(copy.accountPasswordMismatch);
    setSecurityLoading(true);
    try {
      const response = await fetch("/api/store/auth/password", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({currentPassword, newPassword}),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.errorCode || "AUTH_UNAVAILABLE");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSecurityNotice(copy.passwordChanged);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setSecurityError(code === "ACCOUNT_PASSWORD_INCORRECT" ? copy.currentPasswordIncorrect : code === "ACCOUNT_PASSWORD_INVALID" ? copy.accountPasswordRule : copy.accountUnavailable);
    } finally {
      setSecurityLoading(false);
    }
  }

  if (loading) return <main id="main-content" className="route-main"><div className="shell"><div className="profile-skeleton" aria-label={copy.loadingAccount}><span /><span /><span /></div></div></main>;
  if (!account) return <main id="main-content" className="route-main"><div className="shell narrow-route"><EmptyRoute icon={<UserRound size={28} />} title={copy.profileLoginRequired} detail={copy.profileLoginHint} href="/account" label={copy.signIn} /></div></main>;

  const orders = account.orders?.length
    ? account.orders
    : (account.orderCodes || []).map((publicCode): AccountOrder => ({publicCode, status: "", productName: "", amount: 0, currency: "VND"}));
  const needle = orderQuery.trim().toLocaleLowerCase(locale);
  const filteredOrders = orders.filter((order) => !needle || `${order.publicCode} ${order.productName}`.toLocaleLowerCase(locale).includes(needle));
  const transactions = orders.filter((order) => !["pending_payment", "cancelled"].includes(order.status));
  const tabs: Array<{id: ProfileTab; label: string; icon: ReactNode}> = [
    {id: "overview", label: copy.accountOverview, icon: <UserRound size={19} />},
    {id: "orders", label: copy.orderHistory, icon: <ShoppingCart size={19} />},
    {id: "transactions", label: copy.transactionHistory, icon: <ReceiptText size={19} />},
    {id: "security", label: copy.passwordSecurity, icon: <LockKeyhole size={19} />},
  ];

  return <main id="main-content" className="route-main profile-route"><div className="shell"><Breadcrumbs copy={copy} current={copy.manageAccount} /><div className="profile-layout"><aside className="profile-sidebar" aria-label={copy.manageAccount}><div className="profile-identity"><span><UserRound size={22} /></span><div><strong>{account.name}</strong><small>{account.email}</small></div></div><nav>{tabs.map((item) => <Link key={item.id} href={item.id === "overview" ? "/user/profile" : `/user/profile?tab=${item.id}`} className={tab === item.id ? "active" : ""} aria-current={tab === item.id ? "page" : undefined}>{item.icon}<span>{item.label}</span><ChevronRight size={17} /></Link>)}</nav><button type="button" className="profile-signout" onClick={() => void logout()}><X size={18} />{copy.signOut}</button></aside><section className="profile-content">
    {tab === "overview" ? <><div className="profile-heading"><h1>{copy.accountOverview}</h1><p>{copy.accountOverviewHint}</p></div><dl className="profile-facts"><div><dt>{copy.fullName}</dt><dd>{account.name}</dd></div><div><dt>{copy.accountEmail}</dt><dd>{account.email}</dd></div><div><dt>{copy.customerGroup}</dt><dd>{copy.member}</dd></div><div><dt>{copy.joinDate}</dt><dd>{account.createdAt ? formatAccountDate(account.createdAt, locale) : copy.notAvailable}</dd></div></dl><div className="profile-help"><ShieldCheck size={21} /><div><strong>{copy.accountProtected}</strong><p>{copy.accountProtectedHint}</p></div></div></> : null}
    {tab === "orders" ? <><div className="profile-heading"><h1>{copy.orderHistory}</h1><p>{copy.orderHistoryHint}</p></div><label className="profile-order-search"><Search size={18} /><span className="sr-only">{copy.searchOrders}</span><input value={orderQuery} onChange={(event) => setOrderQuery(event.target.value)} placeholder={copy.searchOrders} /></label>{filteredOrders.length ? <div className="profile-table"><div className="profile-table-head"><span>{copy.orderCode}</span><span>{copy.product}</span><span>{copy.amount}</span><span>{copy.status}</span></div>{filteredOrders.map((order) => <Link href={`/order/${encodeURIComponent(order.publicCode)}`} key={order.publicCode} className="profile-table-row"><span data-label={copy.orderCode}><strong>{order.publicCode}</strong><small>{order.createdAt ? formatAccountDate(order.createdAt, locale) : ""}</small></span><span data-label={copy.product}>{order.productName || copy.product}</span><span data-label={copy.amount}>{money(order.amount, locale)}</span><span data-label={copy.status}><em className={`account-order-status status-${order.status || "unknown"}`}>{accountOrderStatus(order.status, copy)}</em><ChevronRight size={16} /></span></Link>)}</div> : <div className="profile-empty"><PackageCheck size={28} /><h2>{copy.accountNoOrders}</h2><p>{copy.accountNoOrdersHint}</p><Link className="primary-button" href="/search">{copy.findProducts}<ArrowRight size={17} /></Link></div>}</> : null}
    {tab === "transactions" ? <><div className="profile-heading"><h1>{copy.transactionHistory}</h1><p>{copy.transactionHistoryHint}</p></div>{transactions.length ? <div className="transaction-list">{transactions.map((order) => <Link key={order.publicCode} href={`/order/${encodeURIComponent(order.publicCode)}`}><span className="transaction-icon"><ShoppingCart size={18} /></span><span><strong>{copy.purchaseTransaction.replace("{product}", order.productName || copy.product)}</strong><small>{order.createdAt ? formatAccountDate(order.createdAt, locale) : order.publicCode}</small></span><b>{money(order.amount, locale)}</b><em className={`account-order-status status-${order.status || "unknown"}`}>{accountOrderStatus(order.status, copy)}</em></Link>)}</div> : <div className="profile-empty"><ReceiptText size={28} /><h2>{copy.noTransactions}</h2><p>{copy.noTransactionsHint}</p></div>}</> : null}
    {tab === "security" ? <><div className="profile-heading"><h1>{copy.passwordSecurity}</h1><p>{copy.passwordSecurityHint}</p></div><div className="security-grid"><form className="security-form" onSubmit={changePassword}><h2>{copy.changePassword}</h2><label><span>{copy.currentPassword}</span><input required type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label><label><span>{copy.newPassword}</span><input required minLength={8} maxLength={128} type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /><small>{copy.accountPasswordRule}</small></label><label><span>{copy.confirmPassword}</span><input required minLength={8} maxLength={128} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>{securityError ? <p className="form-error" role="alert"><AlertCircle size={17} />{securityError}</p> : null}{securityNotice ? <p className="form-success" role="status"><Check size={17} />{securityNotice}</p> : null}<button className="primary-button" type="submit" disabled={securityLoading}>{securityLoading ? copy.saving : copy.saveChanges}</button></form><aside className="security-guidance"><ShieldCheck size={24} /><h2>{copy.strongPassword}</h2><ul><li>{copy.passwordRuleLength}</li><li>{copy.passwordRuleMix}</li><li>{copy.passwordRuleUnique}</li></ul></aside></div><div className="two-factor-later"><div><LockKeyhole size={21} /><span><strong>{copy.twoFactorTitle}</strong><small>{copy.twoFactorGoogleOnly}</small></span></div><span className="coming-soon">{copy.comingLater}</span></div></> : null}
  </section></div></div></main>;
}

function OrderView({order, loading, error, locale, copy, onRefresh, onCancel, onToast}: OrderViewProps) {
  return <main id="main-content" className="route-main"><div className="shell narrow-route"><Breadcrumbs copy={copy} current={copy.orderCreated} />{loading ? <div className="state-message"><RotateCw size={18} />{copy.loadingOrder}</div> : error ? <EmptyRoute icon={<AlertCircle size={28} />} title={error} detail={copy.lookupHint} href="/order/lookup" label={copy.lookup} /> : order ? <OrderPanel order={order} locale={locale} copy={copy} onRefresh={onRefresh} onCancel={onCancel} onToast={onToast} /> : null}</div></main>;
}

function ProductGrid({products, locale, onBuy, onAdd, rail = false}: ProductGridProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const copy = getCopy(locale);
  const seenGroups = new Set<string>();
  const visible = products.filter((product) => {
    if (!product.groupId) return true;
    if (seenGroups.has(product.groupId)) return false;
    seenGroups.add(product.groupId);
    return true;
  });
  const cards = visible.map((product: Product) => <ProductCard key={product.id} product={product} locale={locale} onBuy={() => onBuy(product)} onAdd={() => onAdd(product)} />);
  if (!rail) return <div className="product-grid">{cards}</div>;
  const scrollRail = (direction: number) => railRef.current?.scrollBy({left: direction * Math.max(280, railRef.current.clientWidth * 0.82), behavior: "smooth"});
  return <div className="product-rail-shell"><button className="rail-control" type="button" aria-label={copy.previousProducts} onClick={() => scrollRail(-1)}><ChevronLeft size={18} /></button><div ref={railRef} className="product-grid product-rail">{cards}</div><button className="rail-control" type="button" aria-label={copy.nextProducts} onClick={() => scrollRail(1)}><ChevronRight size={18} /></button></div>;
}
function ProductCard({product, locale, onBuy, onAdd}: {product: Product; locale: Locale; onBuy: () => void; onAdd: () => void}) {
  const copy = getCopy(locale);
  const hasVariants = Boolean(product.variants && product.variants.length > 1);
  return (
    <article className="product-card product-row">
      <Link className="product-card-link" href={productHref(product.id)}>
        <ProductVisual product={product} />
        <div className="product-card-body">
          <div className="product-heading"><h3>{product.name}</h3></div>
          <p title={product.description}>{product.description}</p>
          <span className={`availability ${product.availability}`}><span />{stockLabel(product, copy)}</span>
          <div className="product-facts">
            {product.duration ? <span><Clock3 size={14} />{product.duration}</span> : null}
            {product.warranty ? <span><ShieldCheck size={14} />{product.warranty}</span> : null}
            {typeof product.soldCount === "number" ? <span><PackageCheck size={14} />{copy.soldCount} {countNumber(product.soldCount, locale)}</span> : null}
            {hasVariants ? <span><Tag size={14} />{product.variants?.length} {copy.variant}</span> : null}
          </div>
        </div>
      </Link>
      <div className="product-card-footer">
        <div className="card-price">
          {hasVariants ? <small>{copy.from}</small> : null}
          <strong>{money(product.price, locale)}</strong>
          {product.originalPrice && product.originalPrice > product.price ? <s>{money(product.originalPrice, locale)}</s> : null}
        </div>
        <div className="product-buy">
          <button className="cart-add" type="button" disabled={product.availability === "out_of_stock"} aria-label={`${copy.addToCart}: ${product.name}`} onClick={onAdd}><ShoppingCart size={17} /></button>
          <button type="button" disabled={product.availability === "out_of_stock"} onClick={onBuy}>{product.availability === "out_of_stock" ? copy.soldOut : copy.buy}</button>
        </div>
      </div>
    </article>
  );
}
function ProductVisual({product, large = false}: {product: Product; large?: boolean}) { return <div className={large ? "product-visual detail-image" : "product-visual"}>{product.image ? <Image loading={large ? "eager" : "lazy"} width={900} height={620} src={product.image} alt={product.name} sizes={large ? "(max-width: 780px) 100vw, 50vw" : "(max-width: 780px) 86vw, (max-width: 1100px) 45vw, 300px"} /> : <div className="product-visual-fallback"><Package size={large ? 48 : 38} strokeWidth={1.55} /><small>{product.category}</small></div>}{product.badge ? <span className="product-badge"><Tag size={13} />{product.badge}</span> : null}</div>; }

function CheckoutForm({product, initialQuantity, locale, copy, onCreated}: CheckoutFormProps) {
  const [email, setEmail] = useState(""); const [phone, setPhone] = useState(""); const [customerEmail, setCustomerEmail] = useState(""); const [orderLookupPassword, setOrderLookupPassword] = useState(""); const [quantity, setQuantity] = useState(product.quantityFixed || initialQuantity || 1); const [paymentMethod, setPaymentMethod] = useState<"vnd" | "usdt">("vnd"); const [loading, setLoading] = useState(false); const [error, setError] = useState(""); const idem = useRef<string | null>(null);
  const hasUsdt = Boolean(product.priceUsdt && product.priceUsdt > 0 && product.paymentMethods?.includes("usdt"));
  async function submit(event: FormEvent) { event.preventDefault(); setError(""); if (!email.trim() && !phone.trim()) return setError(copy.requiredContact); if (email && !/^\S+@\S+\.\S+$/.test(email)) return setError(copy.invalidEmail); if (phone && phone.replace(/\D/g, "").length < 8) return setError(copy.invalidPhone); if (orderLookupPassword && orderLookupPassword.length < 4) return setError(copy.lookupPasswordRule); setLoading(true); try { idem.current ||= crypto.randomUUID(); const response = await fetch("/api/store/orders", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({productId: product.id, variantId: product.variants && product.variants.length > 1 ? product.id : undefined, quantity, email, phone, customerEmail, orderLookupPassword, paymentMethod, locale, idempotencyKey: idem.current})}); const payload = await response.json(); if (!response.ok || !payload.success) throw new Error(payload.errorCode || "ORDER_CREATE_FAILED"); onCreated(payload.order); } catch (reason) { setError(errorText(reason instanceof Error ? reason.message : "", copy)); } finally { setLoading(false); } }
  const total = paymentMethod === "usdt" ? usdt((product.priceUsdt || 0) * quantity) : money(product.price * quantity, locale);
  return <form className="checkout-page" onSubmit={submit}><div className="checkout-page-head"><div><p className="route-kicker"><CreditCard size={15} />{copy.checkoutTitle}</p><h1>{copy.checkoutTitle}</h1><p>{copy.checkoutHint}</p></div><Link className="secondary-button" href={productHref(product.id)}><ArrowLeft size={16} />{copy.backToProduct}</Link></div><div className="checkout-grid"><div className="form-stack"><label><span>{copy.email} <small>({copy.optional})</small></span><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label><label><span>{copy.phone} <small>({copy.optional})</small></span><input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+84 912 345 678" /></label>{product.requiresCustomerEmail ? <label><span>{copy.customerEmail}</span><input required type="email" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} placeholder="account@example.com" /><small>{copy.customerEmailHint}</small></label> : null}<label><span>{copy.lookupPassword} <small>({copy.optional})</small></span><input type="password" minLength={4} maxLength={128} autoComplete="new-password" value={orderLookupPassword} onChange={(event) => setOrderLookupPassword(event.target.value)} placeholder={copy.lookupPasswordPlaceholder} /><small>{copy.lookupPasswordHint}</small></label>{!product.quantityFixed ? <label><span>{copy.quantity}</span><input type="number" min={1} max={20} value={quantity} onChange={(event) => setQuantity(Math.max(1, Math.min(20, Number(event.target.value) || 1)))} /></label> : null}{hasUsdt ? <fieldset className="payment-method-picker"><legend>{copy.paymentMethod}</legend><label className={paymentMethod === "vnd" ? "payment-method-option selected" : "payment-method-option"}><input type="radio" name="payment-method" value="vnd" checked={paymentMethod === "vnd"} onChange={() => setPaymentMethod("vnd")} /><span className="payment-method-radio" aria-hidden="true" /><span className="payment-method-copy"><strong><Landmark size={16} />{copy.vndPayment}</strong><small>{copy.paymentNext}</small></span></label><label className={paymentMethod === "usdt" ? "payment-method-option selected" : "payment-method-option"}><input type="radio" name="payment-method" value="usdt" checked={paymentMethod === "usdt"} onChange={() => setPaymentMethod("usdt")} /><span className="payment-method-radio" aria-hidden="true" /><span className="payment-method-copy"><strong><Coins size={16} />{copy.usdtPayment}</strong><small>{copy.usdtPaymentHint}</small></span></label></fieldset> : null}{error ? <p className="form-error" role="alert"><AlertCircle size={17} />{error}</p> : null}</div><aside className="order-summary"><div className="summary-product"><span className="product-icon small"><Package size={21} strokeWidth={1.7} /></span><div><strong>{product.name}</strong><small>{product.duration || copy.automatic}</small></div></div><dl><div><dt>{copy.quantity}</dt><dd>{quantity}</dd></div><div className="summary-total"><dt>{copy.amount}</dt><dd>{total}</dd></div></dl><p><LockKeyhole size={15} />{copy.secureNote}</p></aside></div><div className="checkout-next"><span><ShieldCheck size={16} />{paymentMethod === "usdt" ? copy.usdtPaymentHint : copy.paymentNext}</span><button className="primary-button" type="submit" disabled={loading}>{loading ? copy.creating : copy.continuePayment}<ArrowRight size={17} /></button></div></form>;
}

function LookupForm({copy, onFound}: LookupFormProps) { const [code, setCode] = useState(""); const [contact, setContact] = useState(""); const [orderLookupPassword, setOrderLookupPassword] = useState(""); const [loading, setLoading] = useState(false); const [error, setError] = useState(""); async function submit(event: FormEvent) { event.preventDefault(); setLoading(true); setError(""); try { const response = await fetch("/api/store/orders/lookup", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({publicCode: code, contact, orderLookupPassword})}); const payload = await response.json(); if (!response.ok || !payload.success) throw new Error(payload.errorCode || "ORDER_NOT_FOUND"); onFound(String(payload.publicCode || code).toUpperCase()); } catch (reason) { setError(errorText(reason instanceof Error ? reason.message : "", copy)); } finally { setLoading(false); } } return <form className="lookup-card" onSubmit={submit}><div className="lookup-icon"><Search size={22} /></div><p className="route-kicker">{copy.lookup}</p><h1>{copy.lookupTitle}</h1><p>{copy.lookupHint}</p><div className="form-stack"><label><span>{copy.orderCode}</span><input required value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="ABCD1234..." /></label><label><span>{copy.contact}</span><input required value={contact} onChange={(event) => setContact(event.target.value)} placeholder="you@example.com" /></label><label><span>{copy.lookupPassword} <small>({copy.optional})</small></span><input type="password" maxLength={128} autoComplete="current-password" value={orderLookupPassword} onChange={(event) => setOrderLookupPassword(event.target.value)} placeholder={copy.lookupPasswordPlaceholder} /><small>{copy.lookupPasswordLookupHint}</small></label>{error ? <p className="form-error" role="alert"><AlertCircle size={17} />{error}</p> : null}</div><button className="primary-button full-button" type="submit" disabled={loading}>{loading ? copy.creating : copy.findOrder}<ArrowRight size={17} /></button></form>; }

function OrderPanel({order, locale, copy, onRefresh, onCancel, onToast}: OrderPanelProps & {onCancel: () => Promise<void>}) {
  const [remaining, setRemaining] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const labels: Record<string, string> = {
    pending_payment: copy.waitingPayment,
    paid: copy.preparing,
    processing: copy.preparing,
    delivered: copy.delivered,
    manual_review: copy.manualReview,
    refunded: copy.refunded,
    cancelled: copy.cancelled,
  };
  const terminal = TERMINAL.has(order.status);
  const qrSource = paymentQrSource(order.payment);

  useEffect(() => {
    const tick = () => setRemaining(Math.max(0, Math.floor((new Date(order.expiresAt || 0).getTime() - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [order.expiresAt]);

  function copyValue(value: string) {
    void navigator.clipboard.writeText(value).then(() => onToast(copy.copied));
  }

  async function cancelPendingOrder() {
    if (!window.confirm(copy.cancelOrderConfirm)) return;
    setCancelling(true);
    try {
      await onCancel();
      onToast(copy.cancelled);
    } catch {
      onToast(copy.cancelOrderFailed);
    } finally {
      setCancelling(false);
    }
  }

  const delivery = (order.deliveredAccounts || []).map(deliveryText).filter((item) => item.length > 0);
  function download() {
    const text = [`${copy.orderNumber}: ${order.publicCode}`, copy.deliveredTitle, ...delivery].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], {type: "text/plain;charset=utf-8"}));
    link.download = `${order.publicCode}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const isUsdt = String(order.payment?.provider || "").toLowerCase() === "usdt";
  const usdtRows = [[copy.binancePayId, order.payment?.binancePayId], [copy.bep20Wallet, order.payment?.bep20Wallet], [copy.network, order.payment?.bep20Network], [copy.exactAmount, order.payment?.amountUnique ? usdt(order.payment.amountUnique) : ""], [copy.memo, order.payment?.memo || order.payment?.transactionContent]];
  return <section className="order-page"><div className="order-page-head"><div><p className="route-kicker">{copy.orderNumber}: {order.publicCode}</p><h1>{labels[order.status] || copy.preparing}</h1></div><Link className="secondary-button" href="/search"><ArrowLeft size={16} />{copy.backToCatalog}</Link></div><div className={`status-banner status-${order.status}`}><span className="status-pulse" /><div><strong>{labels[order.status] || copy.preparing}</strong><p>{order.productName} · {order.currency === "USDT" ? usdt(order.amount) : money(order.amount, locale)}</p></div></div>{order.status === "pending_payment" && order.payment ? isUsdt ? <div className="payment-layout"><div className="qr-frame"><strong>{usdt(order.payment.amount || order.amount)}</strong><span><Clock3 size={14} />{copy.paymentExpires}: {Math.floor(remaining / 60).toString().padStart(2, "0")}:{(remaining % 60).toString().padStart(2, "0")}</span></div><div className="payment-details"><p><ShieldCheck size={16} />{copy.usdtPaymentHint}</p>{usdtRows.map(([label, value]) => value ? <div className="copy-row" key={String(label)}><span><small>{label}</small><strong>{value}</strong></span><button type="button" onClick={() => copyValue(String(value))}><Copy size={15} />{copy.copy}</button></div> : null)}</div></div> : <div className="payment-layout"><div className="qr-frame">{qrSource ? <Image unoptimized width={240} height={240} src={qrSource} alt={copy.paymentTitle} /> : <div className="payment-missing" role="alert"><AlertCircle size={22} /><span>{copy.paymentQrUnavailable}</span></div>}<strong>{money(order.amount, locale)}</strong><span><Clock3 size={14} />{copy.paymentExpires}: {Math.floor(remaining / 60).toString().padStart(2, "0")}:{(remaining % 60).toString().padStart(2, "0")}</span></div><div className="payment-details"><p><ShieldCheck size={16} />{copy.paymentHint}</p>{[[copy.bank, order.payment.bankName], [copy.account, order.payment.bankAccount], [copy.accountName, order.payment.accountName], [copy.transferNote, order.payment.transactionContent]].map(([label, value]) => value ? <div className="copy-row" key={String(label)}><span><small>{label}</small><strong>{value}</strong></span><button type="button" onClick={() => copyValue(String(value))}><Copy size={15} />{copy.copy}</button></div> : null)}</div></div> : null}{order.status === "delivered" ? <div className="delivery-box"><h2>{copy.deliveredTitle}</h2><p>{copy.deliveredHint}</p><div className="delivery-list">{delivery.map((item: string, index: number) => <div className="copy-row" key={`${item}-${index}`}><code>{item}</code><button type="button" onClick={() => copyValue(item)}><Copy size={15} />{copy.copy}</button></div>)}</div>{order.usageGuide ? <div className="usage-guide"><h3>{copy.usageGuideTitle}</h3><p>{order.usageGuide}</p></div> : null}<button type="button" className="secondary-button" onClick={download}><Download size={16} />{copy.download}</button></div> : null}{order.status === "manual_review" ? <div className="review-box"><strong>{copy.manualReview}</strong><p>{order.failureReason || copy.errorGeneric}</p><a href={SUPPORT_URL} target="_blank" rel="noreferrer">{copy.openSupport}</a></div> : null}<div className="order-actions-row">{order.status === "pending_payment" ? <button className="danger-button" type="button" onClick={() => void cancelPendingOrder()} disabled={cancelling}><X size={16} />{cancelling ? copy.creating : copy.cancelOrder}</button> : null}{!terminal ? <button className="primary-button" type="button" onClick={onRefresh}><RotateCw size={16} />{copy.refresh}</button> : <a className="primary-button" href={SUPPORT_URL} target="_blank" rel="noreferrer"><Headphones size={16} />{copy.openSupport}</a>}</div></section>;
}

function ProductSkeletonGrid() { return <div className="product-grid" aria-label="Loading products">{[1, 2, 3, 4].map((item) => <div className="product-card skeleton-card" key={item}><div className="skeleton-image" /><div className="skeleton-lines"><span /><span /><span /></div></div>)}</div>; }
function ProductDetailSkeleton() { return <div className="detail-skeleton"><div className="skeleton-image" /><div className="skeleton-lines"><span /><span /><span /><span /></div></div>; }
function Benefit({icon, title, detail}: BenefitProps) { return <div className="benefit"><span className="benefit-icon">{icon}</span><span><strong>{title}</strong><small>{detail}</small></span></div>; }
function SectionHeading({icon, title, detail = "", action, href}: SectionHeadingProps) { return <div className="section-heading"><div><span className="section-icon">{icon}</span><div><h2>{title}</h2>{detail ? <p>{detail}</p> : null}</div></div>{action && href ? <Link className="section-action" href={href}>{action}<ArrowRight size={16} /></Link> : null}</div>; }
function Breadcrumbs({copy, current}: BreadcrumbsProps) { return <div className="breadcrumbs"><Link href="/">{copy.brand}</Link><ArrowRight size={14} /><span>{current}</span></div>; }
function EmptyRoute({icon, title, detail, href, label}: EmptyRouteProps) { return <div className="not-found">{icon}<h1>{title}</h1>{detail ? <p>{detail}</p> : null}<Link className="primary-button" href={href}>{label}</Link></div>; }
