import { expect, type Page } from "@playwright/test";

/** Opens a day page and waits for its editor. */
export async function openDay(page: Page, date?: string) {
  await page.goto(date ? `#/dia/${date}` : "#/");
  await expect(page.locator(".bn-editor").first()).toBeVisible();
}

/** Today's key as the app computes it (browser-local calendar). */
export async function todayKey(page: Page): Promise<string> {
  return page.evaluate(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });
}

/** Types into the last block of the current day and waits for autosave. */
export async function writeInLastBlock(page: Page, text: string) {
  await page.locator(".entry-block .bn-editor").last().click();
  await page.keyboard.press("End");
  await page.keyboard.type(text);
  await waitForSave(page);
}

/** The editor saves 400 ms after the last change. */
export async function waitForSave(page: Page) {
  await page.waitForTimeout(700);
}

/** Leaves the editor so global keyboard shortcuts apply. */
export async function leaveEditor(page: Page) {
  await page.keyboard.press("Escape");
  await page.locator("body").click({ position: { x: 5, y: 300 } });
}
