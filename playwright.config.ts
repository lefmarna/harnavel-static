import { defineConfig, devices } from "@playwright/test";

const isCI = !!process.env.CI;
const url = "http://localhost:4391";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: isCI,
  retries: 0,
  reporter: [[isCI ? "github" : "list"], ["html", { open: "never" }]],
  use: {
    baseURL: url,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: {
    // エージェントから起動すると Astro はサーバーを背後に残して終わるため、--ignore-lock で前面に保つ。
    command: "pnpm preview --port 4391 --ignore-lock",
    url,
    // 別の worktree のサーバーを検査しないよう、使い回さずに失敗させる。
    reuseExistingServer: false,
  },
});
