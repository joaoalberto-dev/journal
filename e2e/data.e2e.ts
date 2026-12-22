import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { openDay, writeInLastBlock } from "./helpers";

test.describe("backup", () => {
  test("exports and imports into a fresh browser", async ({ page, browser }, testInfo) => {
    await openDay(page, "2026-05-01");
    await writeInLastBlock(page, "Para o backup");
    await page.goto("#/todos");

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exportar backup" }).click();
    const path = testInfo.outputPath("backup.json");
    await (await download).saveAs(path);
    const backup = JSON.parse(await readFile(path, "utf8"));
    expect(backup.format).toBe("journal-backup");
    expect(backup.entries).toHaveLength(1);

    const fresh = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
    await fresh.goto(page.url());
    await fresh.locator('.backup input[type="file"]').setInputFiles(path);
    await expect(fresh.getByRole("status")).toHaveText("1 bloco importado.");
    await expect(fresh.locator(".prose")).toHaveText("Para o backup");
  });
});

/**
 * Folder sync uses the File System Access API, whose native picker can't
 * be driven in tests. The fake below hands out a real directory handle
 * from the origin-private file system instead. Copying the sync file
 * between two contexts plays the part of Dropbox or iCloud.
 */
function fakeFolderPicker() {
  const proto = FileSystemDirectoryHandle.prototype as unknown as Record<string, unknown>;
  proto.queryPermission ??= async () => "granted";
  proto.requestPermission ??= async () => "granted";
  (window as unknown as Record<string, unknown>).showDirectoryPicker = async () =>
    (await navigator.storage.getDirectory()).getDirectoryHandle("Sync", { create: true });
}

const syncFile = (page: Page) =>
  page.evaluate(async () => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("Sync", { create: true });
    try {
      return await (await (await dir.getFileHandle("journal.json")).getFile()).text();
    } catch {
      return null;
    }
  });

const putSyncFile = (page: Page, text: string) =>
  page.evaluate(async (text) => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("Sync", { create: true });
    const writable = await (await dir.getFileHandle("journal.json", { create: true })).createWritable();
    await writable.write(text);
    await writable.close();
  }, text);

test.describe("folder sync", () => {
  test.skip(({ isMobile }) => isMobile, "Folder sync is a desktop browser feature.");

  test("merges edits and deletions between two devices", async ({ browser, baseURL }) => {
    const device = async () => {
      const context = await browser.newContext({ serviceWorkers: "block", baseURL });
      await context.addInitScript(fakeFolderPicker);
      return context.newPage();
    };

    // Device A writes and connects the folder.
    const a = await device();
    await openDay(a, "2026-06-01");
    await writeInLastBlock(a, "Escrito em A");
    await a.goto("#/todos");
    await a.getByRole("button", { name: "Escolher pasta para sincronizar" }).click();
    await expect(a.getByRole("status")).toContainText("sincronizado às");
    expect(JSON.parse((await syncFile(a))!).entries).toHaveLength(1);

    // Later edits reach the folder on their own.
    await openDay(a, "2026-06-02");
    await writeInLastBlock(a, "Mais um em A");
    await expect.poll(async () => JSON.parse((await syncFile(a))!).entries.length).toBe(2);

    // Device B has its own entry and receives A's file through the "cloud".
    const b = await device();
    await openDay(b, "2026-06-03");
    await writeInLastBlock(b, "Escrito em B");
    await putSyncFile(b, (await syncFile(a))!);
    await b.goto("#/todos");
    await b.getByRole("button", { name: "Escolher pasta para sincronizar" }).click();
    await expect(b.locator(".all-summary")).toHaveText("3 dias · 3 blocos");

    // B deletes A's first entry.
    await openDay(b, "2026-06-01");
    b.once("dialog", (d) => d.accept());
    const block = b.locator(".entry-block").first();
    await block.hover();
    await block.getByRole("button", { name: "Excluir" }).click();
    await expect
      .poll(async () => JSON.parse((await syncFile(b))!).tombstones.length)
      .toBe(1);

    // A picks up B's entry and the deletion when it regains focus.
    await putSyncFile(a, (await syncFile(b))!);
    await a.goto("#/todos");
    await a.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(a.locator(".all-summary")).toHaveText("2 dias · 2 blocos");
    await expect(a.locator(".prose")).toHaveText(["Escrito em B", "Mais um em A"]);

    await a.getByRole("button", { name: "Desconectar" }).click();
    await expect(a.getByRole("button", { name: "Escolher pasta para sincronizar" })).toBeVisible();
  });
});

test.describe("offline", () => {
  test.use({ serviceWorkers: "allow" });

  test("works without a network after the first visit", async ({ page, context }) => {
    await openDay(page);
    // Wait until the service worker controls the page and has precached the app.
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            if (!navigator.serviceWorker.controller) return false;
            const name = (await caches.keys()).find((k) => k.includes("precache"));
            return !!name && (await (await caches.open(name)).keys()).length > 10;
          }),
        { timeout: 15_000 },
      )
      .toBe(true);

    // Abort every network request. Unlike setOffline, this does not
    // disturb other tests running in parallel in the same browser.
    await context.route("**/*", (route) => route.abort("internetdisconnected"));
    await page.reload();
    await writeInLastBlock(page, "Sem internet");
    await page.goto("#/todos");
    await expect(page.locator(".prose")).toHaveText("Sem internet");
  });
});
