import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { photonMountainRegion } from "../data/regions";

// The map page reads its loop figures from data/cs-regions.json.
// The daily sync refreshes that file from coloradostartups.org.
// The page must not carry its own copy of those numbers.
// When the sync moved the loop to 99 sq mi and 10 roads, the cards still said 170 sq mi and 8 roads.
const page = readFileSync(new URL("../pages/map/index.astro", import.meta.url), "utf8");
const geo = photonMountainRegion.geography;

const cards = page.slice(page.indexOf('class="figs"')).split("</ul>")[0];

describe("the corridor map page figures", () => {
  it("reads the headline cards from the synced loop", () => {
    expect(cards).toContain("{geo.areaSqMi}");
    expect(cards).toContain("{geo.spanMi}");
    expect(cards).toContain("{geo.vsSiliconValley}");
    expect(cards).not.toContain("170");
    expect(cards).not.toContain("1.79");
  });

  it("lists the loop's own roads instead of a hardcoded trace", () => {
    expect(page).toContain("const roads = geo.roads");
    expect(page).not.toMatch(/const roads = \[/);
    expect(geo.roads.length).toBeGreaterThan(8);
  });

  it("labels the road count from the loop", () => {
    expect(page).toContain("{roads.length} roads draw the Colorado Startups loop");
  });
});
