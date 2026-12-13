import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["lib/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["lib/domain/**", "lib/application/**"],
      // just below the values measured when the threshold was introduced
      thresholds: {
        statements: 97,
        branches: 95,
        functions: 95,
        lines: 97,
      },
    },
  },
});
