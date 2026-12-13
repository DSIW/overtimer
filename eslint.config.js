const nextConfig = require("eslint-config-next/core-web-vitals");
const tsPlugin = require("@typescript-eslint/eslint-plugin");
const prettierPlugin = require("eslint-plugin-prettier");
const prettierConfig = require("eslint-config-prettier");
const globals = require("globals");

// Date is mutable, and instances are shared (see docs/adr/0002)
const noDateMutation = {
  selector:
    "CallExpression[callee.object.name!='DateFns'][callee.property.name=/^set(FullYear|Month|Date|Hours|Minutes|Seconds|Milliseconds|Time)$/]",
  message: "Do not mutate a Date; use the date-fns function of the same name.",
};

module.exports = [
  {
    files: ["lib/**/*.{ts,tsx}", "pages/**/*.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", noDateMutation] },
  },
  // Next.js core-web-vitals flat config (includes next, react, react-hooks, @typescript-eslint)
  ...nextConfig,

  // Disable style rules that conflict with prettier
  prettierConfig,

  // Additional rules for TypeScript files (reuse plugins already declared by next config)
  {
    files: ["**/*.ts", "**/*.tsx"],
    plugins: {
      prettier: prettierPlugin,
    },
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.vitest,
      },
    },
    rules: {
      ...tsPlugin.configs["flat/recommended"].rules,
      "prettier/prettier": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "no-console": "error",
    },
  },

  // Keep responsibilities small
  {
    files: ["lib/**/*.{ts,tsx}", "pages/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: {
      "max-lines-per-function": ["error", 60],
      "max-lines": ["error", 150],
      complexity: ["error", 8],
    },
  },

  // Violations that predate the limits; remove an entry once the file is fixed
  {
    files: ["lib/domain/shared/Duration.ts"],
    rules: { complexity: "off" },
  },
  {
    files: [
      "lib/interface/analysis/calendar/CalendarHeatmap.tsx",
      "lib/interface/analysis/timeofday/TimeOfDayDiagram.tsx",
      "lib/interface/timer/start-button/ButtonWithOptions.tsx",
    ],
    rules: { "max-lines-per-function": "off" },
  },

  // JS files: prettier rules only
  {
    files: ["**/*.js", "**/*.jsx"],
    plugins: {
      prettier: prettierPlugin,
    },
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.vitest,
      },
    },
    rules: {
      "prettier/prettier": "error",
      "no-console": "error",
    },
  },

  // the domain is given the current time, so its results are deterministic
  {
    files: ["lib/domain/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        noDateMutation,
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: "Take the current time as an argument.",
        },
        {
          selector:
            "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: "Take the current time as an argument.",
        },
        {
          selector:
            "CallExpression[callee.property.name=/^is(Today|Yesterday|Tomorrow|This[A-Z].*|Past|Future)$/]",
          message: "This reads the clock; compare with a given time instead.",
        },
      ],
    },
  },
];
