export type Locale = "vi" | "en" | "hi" | "ru";

export type Product = {
  id: string;
  name: string;
  description: string;
  category: string;
  badge?: string;
  duration?: string;
  warranty?: string;
  image?: string;
  imageAvailable?: boolean;
  icon?: string;
  price: number;
  priceUsdt?: number;
  originalPrice?: number | null;
  currency: string;
  availability: "available" | "low_stock" | "out_of_stock";
  stock?: number;
  stockKnown?: boolean;
  soldCount?: number;
  recentSoldCount?: number;
  recentRevenue?: number;
  details?: string;
  policy?: string;
  // Explicit warranty terms; policy holds usage/activation conditions for new products.
  warrantyPolicy?: string;
  faq?: Array<{question: string; answer: string}>;
  groupId?: string | null;
  variantLabel?: string | null;
  variants?: Array<{
    id: string;
    label: string;
    price: number;
    originalPrice?: number | null;
    stock?: number;
    stockKnown?: boolean;
    soldCount?: number;
    availability: "available" | "low_stock" | "out_of_stock";
  }>;
  requiresCustomerEmail?: boolean;
  quantityFixed?: number | null;
  deliveryMode?: string;
  promotions?: unknown[];
  sortOrder?: number;
  categoryLabel?: string;
  featured?: boolean;
  bestSeller?: boolean;
  bestSellerRank?: number | null;
  paymentMethods?: Array<"vnd" | "usdt">;
};

export type Banner = {
  id: string;
  title: string;
  subtitle?: string;
  imageAlt: string;
  imageUrl?: string;
  imageAvailable?: boolean;
  productId?: string | null;
  sortOrder?: number;
  placement?: "hero" | "promo_1" | "promo_2" | "promo_3" | "promo_4" | "promo_5" | "promo_6";
  startsAt?: string | null;
  endsAt?: string | null;
};

export type Payment = {
  provider?: string;
  bankName?: string;
  bankAccount?: string;
  accountName?: string;
  amount?: number;
  transactionContent?: string;
  qrBase64?: string | null;
  qrUrl?: string;
  currency?: string;
  memo?: string;
  amountUnique?: number;
  binancePayId?: string;
  bep20Wallet?: string;
  bep20Network?: string;
  channels?: string[];
  expiresAt?: string;
};

export type Order = {
  publicCode: string;
  status: string;
  statusMessage: string;
  productId: string;
  productName: string;
  quantity: number;
  bonusQuantity?: number;
  amount: number;
  currency: string;
  payment?: Payment | null;
  createdAt?: string | null;
  expiresAt?: string | null;
  paidAt?: string | null;
  deliveredAt?: string | null;
  deliveredAccounts?: Array<string | {raw?: string; key?: string; value?: string; label?: string; user?: string; password?: string; verifyEmail?: string}>;
  usageGuide?: string;
  failureReason?: string;
  contact?: { email?: string | null; phone?: string | null };
};

export type OrderResponse = { success: boolean; order: Order };

export const LOCALES: Locale[] = ["vi", "en", "hi", "ru"];
