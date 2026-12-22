import { expect, test } from "@playwright/test";
import { leaveEditor, openDay, todayKey, writeInLastBlock } from "./helpers";

test.describe("navigation", () => {
  test("steps one day at a time with buttons and arrow keys", async ({ page }) => {
    await openDay(page, "2026-01-01");
    await page.getByRole("link", { name: "Dia anterior" }).click();
    await expect(page).toHaveURL(/2025-12-31$/);
    await page.getByRole("link", { name: "Próximo dia" }).click();
    await expect(page).toHaveURL(/2026-01-01$/);

    await leaveEditor(page);
    await page.keyboard.press("ArrowRight");
    await expect(page).toHaveURL(/2026-01-02$/);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(page).toHaveURL(/2025-12-31$/);
  });

  test("arrow keys keep working as text keys inside the editor", async ({ page }) => {
    await openDay(page, "2026-01-05");
    await page.locator(".bn-editor").click();
    await page.keyboard.type("abc");
    await page.keyboard.press("ArrowLeft");
    await expect(page).toHaveURL(/2026-01-05$/);
  });

  test("Shift + arrows jump between written days", async ({ page }) => {
    await openDay(page, "2026-02-01");
    await writeInLastBlock(page, "primeiro");
    await openDay(page, "2026-02-20");
    await writeInLastBlock(page, "segundo");

    await openDay(page, "2026-02-10");
    await leaveEditor(page);
    await page.keyboard.press("Shift+ArrowLeft");
    await expect(page).toHaveURL(/2026-02-01$/);
    await page.keyboard.press("Shift+ArrowRight");
    await expect(page).toHaveURL(/2026-02-20$/);
    await expect(page.getByRole("link", { name: /1 de fevereiro/ })).toBeVisible();
  });

  test("T and the brand go to today", async ({ page }) => {
    const today = await todayKey(page);
    await openDay(page, "2020-05-05");
    await leaveEditor(page);
    await page.keyboard.press("t");
    await expect(page).toHaveURL(new RegExp(`${today}$`));

    await page.goto("#/todos");
    await page.getByRole("link", { name: "Journal" }).click();
    await expect(page).toHaveURL(new RegExp(`${today}$`));
  });

  test("picks a date from the calendar input", async ({ page }) => {
    await openDay(page, "2026-01-01");
    await page.getByLabel("Ir para a data").fill("2026-07-04");
    await expect(page).toHaveURL(/2026-07-04$/);
    await expect(page.locator(".day-title h1")).toHaveText("Sábado, 4 de julho de 2026");
  });

  test("redirects invalid dates to today", async ({ page }) => {
    const today = await todayKey(page);
    await page.goto("#/dia/2026-02-31");
    await expect(page).toHaveURL(new RegExp(`${today}$`));
  });
});
