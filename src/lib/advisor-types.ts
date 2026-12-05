export type AdvisorStrategy = "customer_fit" | "balanced" | "profit";
export type StockPreference = "neutral" | "high_stock";

export type AdvisorSettings = {
  strategy: AdvisorStrategy;
  stockPreference: StockPreference;
  requireKnownStock: boolean;
  minimumStock: number;
  allowUpsell: boolean;
  maxUpsellPercent: number;
  maxRecommendations: number;
};

export type ProductEconomics = {
  cost: number;
  fees: number;
};

export const DEFAULT_ADVISOR_SETTINGS: AdvisorSettings = {
  strategy: "balanced",
  stockPreference: "neutral",
  requireKnownStock: true,
  minimumStock: 1,
  allowUpsell: true,
  maxUpsellPercent: 60,
  maxRecommendations: 3,
};

export function normalizeAdvisorSettings(value: unknown): AdvisorSettings {
  const input = value && typeof value === "object" ? value as Partial<AdvisorSettings> : {};
  const integer = (candidate: unknown, fallback: number, min: number, max: number) => {
    const parsed = Number(candidate);
    return Number.isFinite(parsed) ? Math.round(Math.min(max, Math.max(min, parsed))) : fallback;
  };
  return {
    strategy: input.strategy === "customer_fit" || input.strategy === "profit" ? input.strategy : "balanced",
    stockPreference: input.stockPreference === "high_stock" ? "high_stock" : "neutral",
    requireKnownStock: input.requireKnownStock !== false,
    minimumStock: integer(input.minimumStock, DEFAULT_ADVISOR_SETTINGS.minimumStock, 0, 10_000),
    allowUpsell: input.allowUpsell !== false,
    maxUpsellPercent: integer(input.maxUpsellPercent, DEFAULT_ADVISOR_SETTINGS.maxUpsellPercent, 0, 100),
    maxRecommendations: integer(input.maxRecommendations, DEFAULT_ADVISOR_SETTINGS.maxRecommendations, 1, 3),
  };
}
