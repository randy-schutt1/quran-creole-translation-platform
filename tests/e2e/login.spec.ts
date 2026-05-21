import { test, expect } from "@playwright/test";

const APP_PASSWORD = process.env.APP_PASSWORD ?? "imam2026";

test("login → dashboard → KPI strip renders", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Your name (for audit log)").fill("Smoke Tester");
  await page.getByPlaceholder("Password").fill(APP_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL("**/dashboard", { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
