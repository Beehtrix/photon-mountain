import { describe, expect, it } from "vitest";
import { API_CATALOG_TYPE, CARD_TYPE, CATALOG_TYPE, aiCatalog, apiCatalog, serverCard } from "./card";
import { VERSION } from "./server";

describe("the server card, AI catalog, and API catalog", () => {
  it("fills the card's required fields within the schema's limits, and names the serving origin", () => {
    const card = serverCard("https://photonmountain.co");
    expect(card.$schema).toBe("https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json");
    expect(card.name).toMatch(/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
    expect(card.version).toBe(VERSION);
    expect(card.description.length).toBeLessThanOrEqual(100);
    expect(card.remotes[0]).toMatchObject({ type: "streamable-http", url: "https://photonmountain.co/mcp" });
    expect(serverCard("https://x.workers.dev").remotes[0].url).toBe("https://x.workers.dev/mcp");
  });

  it("points the catalog at the card and builds the RFC 9727 API catalog", () => {
    const catalog = aiCatalog("https://photonmountain.co");
    expect(catalog.specVersion).toBe("0.9");
    const entry = catalog.entries[0];
    expect(entry).toEqual({ identifier: "urn:air:photonmountain.co:mcp:corridor", type: CARD_TYPE, url: "https://photonmountain.co/mcp/server-card" });

    const api = apiCatalog("https://photonmountain.co");
    expect(API_CATALOG_TYPE).toContain("application/linkset+json");
    expect(CATALOG_TYPE).toBe("application/ai-catalog+json");
    expect(api.linkset[0].anchor).toBe("https://photonmountain.co/");
    expect(api.linkset[0].service[0].href).toBe("https://photonmountain.co/mcp");
    expect(api.linkset[0].item.some((x) => x.href === "https://photonmountain.co/data/cs-regions.json")).toBe(true);
  });
});
