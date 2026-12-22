import { expect, test } from "@playwright/test";
import { openDay, todayKey, writeInLastBlock } from "./helpers";

test.describe("all entries", () => {
  test.beforeEach(async ({ page }) => {
    await openDay(page, "2026-04-02");
    await writeInLastBlock(page, "Café crème with crème brûlée");
    await openDay(page, "2026-04-15");
    await writeInLastBlock(page, "A walk in the park");
  });

  test("lists every day, newest first, grouped by month", async ({ page }) => {
    await page.goto("#/all");
    await expect(page.locator(".all-summary")).toHaveText("2 days · 2 entries");
    const titles = page.locator(".day-section-date");
    await expect(titles).toHaveText(["April 15", "April 2"]);
    await expect(page.locator(".month-heading")).toHaveText(["April 2026"]);
    await page.locator(".day-section-title a").first().click();
    await expect(page).toHaveURL(/2026-04-15$/);
  });

  test("searches ignoring accents and case and highlights hits", async ({ page }) => {
    await page.goto("#/all");
    await page.getByLabel("Search entries").fill("BRULEE cafe");
    await expect(page.locator(".all-summary")).toHaveText("1 entry in 1 day");
    await expect(page.locator("mark")).toHaveText(["Café", "brûlée"]);
    await expect(page).toHaveURL(/q=BRULEE/);

    await page.reload();
    await expect(page.getByLabel("Search entries")).toHaveValue("BRULEE cafe");

    await page.getByLabel("Search entries").fill("nonexistent");
    await expect(page.locator(".all-summary")).toHaveText("No results.");
  });

  test("calendar marks written days and links to them", async ({ page }) => {
    await page.goto("#/all");
    const today = await todayKey(page);
    const calendar = page.getByRole("region", { name: "Calendar" });
    // Walk from the current month back to April 2026.
    const [ty, tm] = today.split("-").map(Number);
    for (let i = 0; i < (ty - 2026) * 12 + (tm - 4); i++) {
      await calendar.getByRole("button", { name: "Previous month" }).click();
    }
    await expect(calendar.locator("h2")).toHaveText("April 2026");
    await expect(calendar).toContainText("2 days written");
    await expect(calendar.locator(".calendar-day[data-written]")).toHaveText(["2", "15"]);
    await calendar.getByRole("link", { name: /April 15, 2026, has entries/ }).click();
    await expect(page).toHaveURL(/2026-04-15$/);
  });

  test("theme toggle persists across reloads", async ({ page }) => {
    await page.goto("#/all");
    const html = page.locator("html");
    const initial = await html.getAttribute("data-theme");
    await page.getByRole("button", { name: /Switch to .* mode/ }).click();
    const toggled = initial === "dark" ? "light" : "dark";
    await expect(html).toHaveAttribute("data-theme", toggled);
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", toggled);
  });
});
