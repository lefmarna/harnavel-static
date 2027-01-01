import { expect, test } from "@playwright/test";

test("トップページの部品が、ブラウザのエラーなしで動く", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });

  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "0 回押しました" }).click();

  await expect(page.getByRole("button", { name: "1 回押しました" })).toBeVisible();
  // CSP に反したスクリプトやスタイルも、ここに出る。
  expect(errors).toEqual([]);
});

test("存在しない URL は、404 のステータスと専用のページを返す", async ({ page }) => {
  const response = await page.goto("/missing/");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "ページが見つかりません" })).toBeVisible();
});
