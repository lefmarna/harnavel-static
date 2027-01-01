import { defineConfig } from "vite-plus";

// 検査の設定だけを置く。サイトのビルドは astro.config.ts が担い、このファイルを読まない。
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
  },
  staged: {
    "*.{astro,cjs,cts,js,jsx,mjs,mts,ts,tsx}": "vp lint --fix --no-error-on-unmatched-pattern",
    "*.{astro,cjs,css,cts,html,js,json,jsonc,jsx,md,mjs,mts,toml,ts,tsx,yaml,yml}":
      "vp fmt --no-error-on-unmatched-pattern",
    // 全体検証を staged の外へ出すと、未ステージ差分の復元後に検証してしまう。
    "*": () => "pnpm check:hooks",
  },
  lint: {
    categories: {
      correctness: "error",
    },
    plugins: ["import", "jsx-a11y", "typescript", "unicorn", "oxc", "react", "vitest"],
    options: {
      reportUnusedDisableDirectives: "error",
    },
    rules: {
      "eslint/no-fallthrough": "error",
      "import/default": "off",
      "import/namespace": "off",
      "import/no-cycle": "error",
      // 正しい ARIA の部品や props で中身を渡す部品にも反応するため、外す。
      "jsx-a11y/control-has-associated-label": "off",
      "jsx-a11y/heading-has-content": "off",
      "jsx-a11y/interactive-supports-focus": "off",
      "jsx-a11y/no-autofocus": "off",
      "jsx-a11y/no-noninteractive-element-interactions": "off",
      "jsx-a11y/no-noninteractive-element-to-interactive-role": "off",
      "jsx-a11y/no-redundant-roles": "off",
      "jsx-a11y/prefer-tag-over-role": "off",
      "jsx-a11y/tabindex-no-positive": "off",
      "react/no-danger": "error",
      "react/rules-of-hooks": "error",
      "react/capitalized-calls": "warn",
      "typescript/ban-ts-comment": "error",
      "typescript/no-empty-object-type": "error",
      "typescript/no-explicit-any": "error",
      "typescript/no-misused-promises": [
        "error",
        {
          checksVoidReturn: {
            attributes: false,
          },
        },
      ],
      "typescript/no-unsafe-assignment": "error",
      "typescript/no-unsafe-argument": "error",
      "typescript/no-unsafe-call": "error",
      "typescript/no-unsafe-function-type": "error",
      "typescript/no-unsafe-member-access": "error",
      "typescript/no-unsafe-return": "error",
      "typescript/switch-exhaustiveness-check": "error",
      "typescript/no-useless-default-assignment": "off",
      // ループで題名を変数から渡すテストにも反応するため、外す。
      "vitest/valid-title": "off",
    },
    overrides: [
      {
        files: ["src/**/*.{ts,tsx}"],
        env: {
          browser: true,
        },
        rules: {
          "import/no-nodejs-modules": "error",
        },
      },
      {
        files: ["scripts/**/*.{mjs,ts}", "e2e/**/*.ts", "*.config.ts"],
        env: {
          node: true,
        },
      },
      {
        files: ["**/*.{js,mjs,cjs}"],
        rules: {
          "typescript/no-unsafe-assignment": "off",
          "typescript/no-unsafe-argument": "off",
          "typescript/no-unsafe-call": "off",
          "typescript/no-unsafe-member-access": "off",
          "typescript/no-unsafe-return": "off",
        },
      },
    ],
  },
  fmt: {
    sortImports: true,
    sortTailwindcss: {
      stylesheet: "src/styles/global.css",
      functions: ["clsx", "cn", "cva"],
    },
    overrides: [
      {
        files: ["*.md"],
        options: {
          embeddedLanguageFormatting: "off",
        },
      },
    ],
  },
});
