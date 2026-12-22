import { expect, test } from "@playwright/test";
import { openDay, todayKey, writeInLastBlock } from "./helpers";

test.describe("all entries", () => {
  test.beforeEach(async ({ page }) => {
    await openDay(page, "2026-04-02");
    await writeInLastBlock(page, "Café com açúcar pela manhã");
    await openDay(page, "2026-04-15");
    await writeInLastBlock(page, "Caminhada no parque");
  });

  test("lists every day, newest first, grouped by month", async ({ page }) => {
    await page.goto("#/todos");
    await expect(page.locator(".all-summary")).toHaveText("2 dias · 2 blocos");
    const titles = page.locator(".day-section-date");
    await expect(titles).toHaveText(["15 de abril", "2 de abril"]);
    await expect(page.locator(".month-heading")).toHaveText(["Abril de 2026"]);
    await page.locator(".day-section-title a").first().click();
    await expect(page).toHaveURL(/2026-04-15$/);
  });

  test("searches ignoring accents and case and highlights hits", async ({ page }) => {
    await page.goto("#/todos");
    await page.getByLabel("Buscar nos registros").fill("ACUCAR cafe");
    await expect(page.locator(".all-summary")).toHaveText("1 bloco em 1 dia");
    await expect(page.locator("mark")).toHaveText(["Café", "açúcar"]);
    await expect(page).toHaveURL(/q=ACUCAR/);

    await page.reload();
    await expect(page.getByLabel("Buscar nos registros")).toHaveValue("ACUCAR cafe");

    await page.getByLabel("Buscar nos registros").fill("inexistente");
    await expect(page.locator(".all-summary")).toHaveText("Nenhum resultado.");
  });

  test("calendar marks written days and links to them", async ({ page }) => {
    await page.goto("#/todos");
    const today = await todayKey(page);
    const calendar = page.getByRole("region", { name: "Calendário" });
    // Walk from the current month back to April 2026.
    const [ty, tm] = today.split("-").map(Number);
    for (let i = 0; i < (ty - 2026) * 12 + (tm - 4); i++) {
      await calendar.getByRole("button", { name: "Mês anterior" }).click();
    }
    await expect(calendar.locator("h2")).toHaveText("Abril de 2026");
    await expect(calendar).toContainText("2 dias escritos");
    await expect(calendar.locator(".calendar-day[data-written]")).toHaveText(["2", "15"]);
    await calendar.getByRole("link", { name: /15 de abril de 2026, com registro/ }).click();
    await expect(page).toHaveURL(/2026-04-15$/);
  });

  test("theme toggle persists across reloads", async ({ page }) => {
    await page.goto("#/todos");
    const html = page.locator("html");
    const initial = await html.getAttribute("data-theme");
    await page.getByRole("button", { name: /Ativar modo/ }).click();
    const toggled = initial === "dark" ? "light" : "dark";
    await expect(html).toHaveAttribute("data-theme", toggled);
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", toggled);
  });
});
