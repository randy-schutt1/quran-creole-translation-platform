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
  // Al-Fatihah in the mock data, Al-Faatiha in the database.
  await expect(page.getByRole("heading", { level: 1, name: /Al-Fa+tihah?/ })).toBeVisible();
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

test("admin page hides destructive maintenance controls", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText("Danger Zone")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /reset reviewer data/i })).toHaveCount(0);
});

test("maintenance reset requires backup acknowledgement and typed phrase", async ({ page }) => {
  await page.goto("/admin/system/maintenance");
  await expect(page.getByText("Protected Maintenance Area")).toBeVisible();
  const resetButton = page.getByRole("button", { name: /reset reviewer data/i });
  await expect(resetButton).toBeDisabled();
  await page.getByLabel(/type reset reviewer data/i).fill("RESET REVIEWER DATA");
  await expect(resetButton).toBeDisabled();
  await page.getByLabel(/backup\/export/i).check();
  await expect(resetButton).toBeEnabled();
});

test("export endpoint returns a CSV", async ({ page }) => {
  const r = await page.request.get("/api/export?type=glossary&format=csv");
  expect(r.ok()).toBeTruthy();
  expect(r.headers()["content-type"]).toContain("text/csv");
});

test("mobile reviewer loads", async ({ page }) => {
  await page.goto("/m/review?surah=1&ayah=1");
  await expect(page.getByText("Mobile Reviewer")).toBeVisible();
  await expect(page.getByText("Arabic Text")).toBeVisible();
});
