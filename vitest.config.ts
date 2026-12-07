import {defineConfig} from "vitest/config";

export default defineConfig({
  resolve: {alias: {"@": new URL("./src", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")}},
  test: {
    include: ["src/**/*.test.ts"],
    exclude: ["node_modules/**", "node_modules.incomplete-backup/**", ".next/**"],
  },
});
