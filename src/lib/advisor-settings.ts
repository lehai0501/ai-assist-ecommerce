import "server-only";

import {randomBytes} from "node:crypto";
import {mkdir, readFile, rename, writeFile} from "node:fs/promises";
import path from "node:path";

import {aiBackendMode, aiServicePath} from "./ai-service-runtime";
import {normalizeAdvisorSettings, type AdvisorSettings} from "./advisor-types";
import {coreFetch} from "./core-api";
import {demoProductEconomics} from "./product-economics";

const SETTINGS_FILE = path.join(process.cwd(), "mock-data", "advisor-settings.json");
let writeQueue = Promise.resolve();

function environmentDefaults() {
  return normalizeAdvisorSettings({
    strategy: process.env.AI_ADVISOR_STRATEGY,
    stockPreference: process.env.AI_ADVISOR_STOCK_PREFERENCE,
    requireKnownStock: process.env.AI_ADVISOR_REQUIRE_KNOWN_STOCK !== "false",
    minimumStock: process.env.AI_ADVISOR_MINIMUM_STOCK,
    allowUpsell: process.env.AI_ADVISOR_ALLOW_UPSELL !== "false",
    maxUpsellPercent: process.env.AI_ADVISOR_MAX_UPSELL_PERCENT,
    maxRecommendations: process.env.AI_ADVISOR_MAX_RECOMMENDATIONS,
  });
}

async function readLocalSettings() {
  try {
    return normalizeAdvisorSettings(JSON.parse(await readFile(SETTINGS_FILE, "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return environmentDefaults();
    throw error;
  }
}

async function writeLocalSettings(settings: AdvisorSettings) {
  const task = writeQueue.then(async () => {
    await mkdir(path.dirname(SETTINGS_FILE), {recursive: true});
    const temporary = `${SETTINGS_FILE}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
    await writeFile(temporary, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
    await rename(temporary, SETTINGS_FILE);
  });
  writeQueue = task.catch(() => undefined);
  await task;
}

export async function getAdvisorSettings() {
  if (aiBackendMode === "remote") {
    const response = await coreFetch<{settings: unknown}>(aiServicePath("advisor-settings"));
    return normalizeAdvisorSettings(response.settings);
  }
  return readLocalSettings();
}

export async function saveAdvisorSettings(value: unknown) {
  const settings = normalizeAdvisorSettings(value);
  if (aiBackendMode === "remote") {
    const response = await coreFetch<{settings: unknown}>(aiServicePath("advisor-settings"), {
      method: "PUT",
      body: JSON.stringify({settings}),
    });
    return normalizeAdvisorSettings(response.settings);
  }
  await writeLocalSettings(settings);
  return settings;
}

export function getLocalProductEconomics() {
  return demoProductEconomics;
}

export function getAdvisorSettingsStatus(productIds: string[]) {
  const coveredProducts = productIds.filter((id) => demoProductEconomics[id]).length;
  return {
    mode: aiBackendMode === "remote" ? "core" as const : "local" as const,
    economicsCoverage: aiBackendMode === "remote" ? null : {coveredProducts, totalProducts: productIds.length},
  };
}
