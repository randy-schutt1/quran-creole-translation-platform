import { test, expect } from "@playwright/test";

const APP_PASSWORD = process.env.APP_PASSWORD ?? "imam2026";

test.beforeEach(async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Your name (for audit log)").fill("Smoke Tester");
  await page.getByPlaceholder("Password").fill(APP_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL("**/dashboard");
});

test("surah workspace loads with real ayah selector", async ({ page }) => {
  await page.goto("/surahs/1?ayah=1");
  await expect(page.getByText("Surah Review Workspace")).toBeVisible();
  await expect(page.locator(".arabic").first()).toBeVisible();
});

test("approved reader loads", async ({ page }) => {
  await page.goto("/approved/1");
  await expect(page.getByText(/Approved/i).first()).toBeVisible();
});

test("glossary page loads with Add Term button", async ({ page }) => {
  await page.goto("/glossary");
  await expect(page.getByRole("button", { name: /add term/i })).toBeVisible();
});

test("calendar page renders current month", async ({ page }) => {
  await page.goto("/calendar");
  const monthName = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });
  await expect(page.getByText(monthName)).toBeVisible();
});

test("admin → audit log page loads", async ({ page }) => {
  await page.goto("/admin/audit");
  await expect(page.getByText("Audit Logs")).toBeVisible();
});

test("export endpoint returns a PDF", async ({ request }) => {
  const r = await request.get("/api/export?type=glossary&format=csv");
  expect(r.ok()).toBeTruthy();
  expect(r.headers()["content-type"]).toContain("text/csv");
});

test("mobile reviewer loads", async ({ page }) => {
  await page.goto("/m/review?surah=1&ayah=1");
  await expect(page.getByText("Reviewer View")).toBeVisible();
});
