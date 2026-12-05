import "server-only";

import type {ProductEconomics} from "./advisor-types";

// Demo-only private economics. Real deployments provide these values from the
// protected advisor endpoint; they are never merged into public product JSON.
export const demoProductEconomics: Record<string, ProductEconomics> = {
  sale_link18mgemini: {cost: 25_000, fees: 2_000},
  capcutpro1mcanhan: {cost: 25_000, fees: 3_000},
  capcut_6m_bhf: {cost: 185_000, fees: 10_000},
  ytb_3m_bhf: {cost: 78_000, fees: 5_000},
  ytb_6m_bhff: {cost: 175_000, fees: 8_000},
  ytb_12m_bhf: {cost: 310_000, fees: 12_000},
  canvaprobhf: {cost: 38_000, fees: 4_000},
  gptapbh1d: {cost: 73_000, fees: 5_000},
  gptapbh30d_ggpay: {cost: 110_000, fees: 5_000},
  cookienetflix: {cost: 23_000, fees: 2_000},
  linkedin_car3m: {cost: 29_000, fees: 2_000},
  tool_sourcebotbandau: {cost: 115_000, fees: 8_000},
};
