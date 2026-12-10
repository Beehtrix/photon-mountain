import { expect, test } from "@playwright/test";

test.describe("the map page", () => {
  test("lists all 53 sites, counts each category, and filters the list and the poster", async ({ page }) => {
    await page.goto("/map/");
    await expect(page.locator("[data-sites] li")).toHaveCount(53);
    const counts = await page.locator("[data-legend] [data-cat] ~ .count").allTextContents();
    expect(counts.map(Number).reduce((a, b) => a + b, 0)).toBe(53);
    const box = page.locator("[data-legend] input[data-cat='Transit Station']");
    const transit = page.locator("[data-sites] li[data-cat='Transit Station']");
    await expect(transit.first()).toBeVisible();
    await box.uncheck();
    await expect(transit.first()).toBeHidden();
    await expect(page.locator(".poster circle[data-cat='Transit Station']").first()).toHaveClass(/off/);
  });

  test("draws the poster without asking any tile server", async ({ page }) => {
    const tiles: string[] = [];
    page.on("request", (r) => { if (/openfreemap|mapterhorn/.test(r.url())) tiles.push(r.url()); });
    await page.goto("/map/");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("svg.poster path.ring")).toBeVisible();
    expect(tiles).toEqual([]);
  });

  test("credits OpenStreetMap and shows the synced 99 sq mi Colorado Startups loop", async ({ page }) => {
    await page.goto("/map/");
    await expect(page.locator(".credits")).toContainText("OpenStreetMap contributors");
    await expect(page.locator(".src")).toContainText("99 sq mi");
    await expect(page.locator(".src")).toContainText("25.4 mi");
    await expect(page.locator(".src")).toContainText("1.04×");
    await expect(page.locator(".src")).toContainText("Brighton Blvd");
  });
});

test("a site in the list lights its dot on the poster", async ({ page }) => {
  await page.goto("/map/");
  const first = page.locator("[data-sites] button[data-site]:not([data-building])").first();
  const name = await first.getAttribute("data-site");
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(`.poster .dot[data-name="${name}"]`)).toHaveClass(/on/);
});

test("a second click on the same site clears its highlight", async ({ page }) => {
  await page.goto("/map/");
  const first = page.locator("[data-sites] button[data-site]:not([data-building])").first();
  await first.click();
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".poster .dot.on")).toHaveCount(0);
});

test("the live map loads only on request, then takes over from the poster", async ({ page }) => {
  const lib: string[] = [];
  page.on("request", (r) => { if (/maplibre|openfreemap/.test(r.url())) lib.push(r.url()); });
  await page.goto("/map/");
  await page.waitForLoadState("networkidle");
  expect(lib).toEqual([]);
  await page.getByRole("button", { name: "Open the live map" }).click();
  // Wait for the map or the page's own failure line, then fail on that line so the report says why.
  const failed = page.locator("[data-status]", { hasText: "The live map did not load" });
  await expect(page.locator(".maplibregl-canvas").or(failed)).toBeVisible({ timeout: 25_000 });
  await expect(failed).toHaveCount(0);
  await expect(page.locator("svg.poster")).toBeHidden({ timeout: 10_000 });
});
