import { expect, test } from "@playwright/test";
import { openDay, waitForSave, writeInLastBlock } from "./helpers";

test.describe("day view", () => {
  test("opens today with an editor ready to type", async ({ page }) => {
    await openDay(page);
    await expect(page).toHaveURL(/#\/dia\/\d{4}-\d{2}-\d{2}$/);
    await expect(page.locator(".day-eyebrow")).toHaveText("Hoje");
    await expect(page.locator(".entry-block")).toHaveCount(1);
    // The first block of today is focused: typing goes straight in.
    await page.keyboard.type("Direto no editor");
    await waitForSave(page);
    await page.reload();
    await expect(page.locator(".entry-block .bn-editor")).toContainText("Direto no editor");
  });

  test("groups insertion blocks of the same day", async ({ page }) => {
    await openDay(page, "2026-03-10");
    await writeInLastBlock(page, "Manhã");
    await page.getByRole("button", { name: "Novo bloco" }).click();
    await page.keyboard.type("Tarde");
    await waitForSave(page);
    await page.reload();
    const blocks = page.locator(".entry-block");
    await expect(blocks).toHaveCount(2);
    await expect(blocks.nth(0)).toContainText("Manhã");
    await expect(blocks.nth(1)).toContainText("Tarde");
    await expect(blocks.nth(0).locator("time")).toHaveText(/^\d{2}:\d{2}$/);
  });

  test("does not keep empty blocks", async ({ page }) => {
    await openDay(page, "2026-03-11");
    await writeInLastBlock(page, "Único");
    await page.getByRole("button", { name: "Novo bloco" }).click();
    await page.reload();
    await expect(page.locator(".entry-block")).toHaveCount(1);
  });

  test("deletes a block after confirmation", async ({ page }) => {
    await openDay(page, "2026-03-12");
    await writeInLastBlock(page, "Fica");
    await page.getByRole("button", { name: "Novo bloco" }).click();
    await page.keyboard.type("Sai");
    await waitForSave(page);
    page.once("dialog", (d) => d.accept());
    const second = page.locator(".entry-block").nth(1);
    await second.hover();
    await second.getByRole("button", { name: "Excluir" }).click();
    await expect(page.locator(".entry-block")).toHaveCount(1);
    await page.reload();
    await expect(page.locator(".entry-block")).toHaveCount(1);
    await expect(page.locator(".entry-block")).toContainText("Fica");
  });

  test("saves pending edits when leaving the day", async ({ page }) => {
    await openDay(page, "2026-03-13");
    await page.locator(".bn-editor").click();
    await page.keyboard.type("Salvo mesmo saindo rápido");
    await page.getByRole("link", { name: "Dia anterior" }).click();
    await page.goto("#/todos");
    await expect(page.locator(".prose")).toContainText("Salvo mesmo saindo rápido");
  });
});

test.describe("editor", () => {
  test.skip(({ isMobile }) => isMobile, "Hover and selection menus are desktop interactions.");

  test("offers Notion-style menus and shortcuts", async ({ page }) => {
    await openDay(page, "2026-03-14");
    await page.locator(".bn-editor").click();

    await page.keyboard.type("/");
    await expect(page.locator(".bn-suggestion-menu")).toBeVisible();
    await expect(page.locator(".bn-suggestion-menu")).toContainText("Título");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Backspace");

    await page.keyboard.type("## Seção");
    await page.keyboard.press("Enter");
    await page.keyboard.type("- item");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await page.keyboard.type("[] tarefa");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await page.keyboard.type("palavra");
    await expect(page.locator('[data-content-type="heading"][data-level="2"]')).toHaveText("Seção");
    await expect(page.locator('[data-content-type="bulletListItem"]')).toHaveText("item");
    await expect(page.locator('[data-content-type="checkListItem"]')).toHaveText("tarefa");

    await page.keyboard.press("Shift+Home");
    await expect(page.locator(".bn-formatting-toolbar")).toBeVisible();
    await page.keyboard.press("ControlOrMeta+b");
    await expect(page.locator(".bn-editor strong")).toHaveText("palavra");

    await page.locator('[data-content-type="heading"]').hover();
    await expect(page.locator(".bn-side-menu")).toBeVisible();
  });
});
