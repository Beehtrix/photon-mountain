import { type APIRequestContext, expect, test } from "@playwright/test";
import { readRpc } from "../src/mcp/rpc";

// These run against `wrangler dev` (playwright.config.ts), so they go through the real Worker and assets.
const rpc = (request: APIRequestContext, method: string, params: object = {}) =>
  request.post("/mcp", {
    headers: { accept: "application/json, text/event-stream", "content-type": "application/json", "mcp-protocol-version": "2025-11-25" },
    data: { jsonrpc: "2.0", id: 1, method, params },
  });

test.describe("the MCP endpoint", () => {
  test("lists 11 tools and reads one site and region_activity through the Worker", async ({ request }) => {
    const list = await readRpc(await rpc(request, "tools/list"));
    expect(list.result?.tools).toHaveLength(11);
    const first = (await (await request.get("/data/sites.json")).json()).sites[0];
    const got = await readRpc(await rpc(request, "tools/call", { name: "get_site", arguments: { name: first.name } }));
    expect(JSON.parse(got.result?.content[0].text)).toMatchObject({ name: first.name, credit: expect.stringContaining("OpenStreetMap") });
    const standing = await readRpc(await rpc(request, "tools/call", { name: "region_activity", arguments: {} }));
    expect(JSON.parse(standing.result?.content[0].text)).toMatchObject({ standing: "#1 of 6" });
  });

  test("enforces GET 303/405, bad Origin 403, and /connect/ 301 redirect", async ({ request }) => {
    const htmlGet = await request.get("/mcp", { headers: { accept: "text/html" }, maxRedirects: 0 });
    expect(htmlGet.status()).toBe(303);
    expect(htmlGet.headers().location).toBe("/ai/");

    const nonHtmlGet = await request.get("/mcp", { headers: { accept: "application/json" } });
    expect(nonHtmlGet.status()).toBe(405);
    expect(nonHtmlGet.headers().allow).toBe("POST");

    const badOrigin = await request.post("/mcp", {
      headers: {
        origin: "https://evil.example",
        accept: "application/json, text/event-stream",
        "content-type": "application/json",
      },
      data: { jsonrpc: "2.0", id: 1, method: "tools/list" },
    });
    expect(badOrigin.status()).toBe(403);

    const connectRedir = await request.get("/connect/", { maxRedirects: 0 });
    expect(connectRedir.status()).toBe(301);
    expect(connectRedir.headers().location).toBe("/ai/");
  });

  test("serves all 3 discovery files, /ai/ (7 apps), and /data/", async ({ request, page }) => {
    const card = await request.get("/mcp/server-card");
    expect(card.headers()["content-type"]).toBe("application/mcp-server-card+json");
    expect((await card.json()).remotes[0].url).toMatch(/\/mcp$/);

    const wkCard = await request.get("/.well-known/mcp/server-card.json");
    expect(wkCard.headers()["content-type"]).toBe("application/mcp-server-card+json");
    expect((await wkCard.json()).remotes[0].url).toMatch(/\/mcp$/);

    const cat = await request.get("/.well-known/ai-catalog.json");
    expect(cat.headers()["content-type"]).toBe("application/ai-catalog+json");
    expect((await cat.json()).entries[0].type).toBe("application/mcp-server-card+json");

    const api = await request.get("/.well-known/api-catalog");
    expect(api.headers()["content-type"]).toContain("application/linkset+json");
    expect((await api.json()).linkset[0].service[0].href).toMatch(/\/mcp$/);

    await page.goto("/ai/");
    await expect(page.locator("[data-app]")).toHaveCount(7);
    await expect(page.locator("[data-app=ai-devin]")).toContainText("~/.config/devin/mcp_config.json");
    await expect(page.locator("[data-app=ai-antigravity]")).toContainText("agy mcp add --type http photon-mountain");
    await expect(page.locator("[data-app=ai-antigravity]")).toContainText("serverUrl");
    await expect(page.locator(".tools li")).toHaveCount(11);

    await page.goto("/data/");
    await expect(page.locator(".connect li")).toHaveCount(4);
    for (const pre of await page.locator(".connect pre").allTextContents()) expect(pre).toContain("/mcp");
  });
});
