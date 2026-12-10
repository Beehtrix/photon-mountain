import { beforeEach, describe, expect, it } from "vitest";
import { anchors, companies, figures, sites } from "./data/corridor";
import { csRegions } from "./data/regions";
import { readRpc } from "./mcp/rpc";
import worker, { type Env, HEADERS, resetHandler } from "./worker";

const files: Record<string, object> = {
  "/data/companies.json": { companies },
  "/data/anchors.json": { anchors },
  "/data/sites.json": { sites },
  "/data/figures.json": { figures },
  "/data/cs-regions.json": { regions: csRegions },
};
const env = (allow = true, seen: string[] = []): Env => ({
  ASSETS: { fetch: async (r) => { const p = new URL(r.url).pathname; seen.push(p); return files[p] ? Response.json(files[p]) : new Response("page", { status: p === "/" ? 200 : 404 }); } },
  MCP_LIMIT: { limit: async () => ({ success: allow }) },
});
const call = (e: Env, path = "/mcp", host = "photonmountain.co", extraHeaders: Record<string, string> = {}) =>
  worker.fetch(new Request(`https://${host}${path}`, {
    method: "POST",
    headers: {
      host,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2025-11-25",
      ...extraHeaders,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  }), e);

describe("the Worker", () => {
  beforeEach(() => resetHandler());
  it("hands every path but /mcp and discovery to the static assets", async () => {
    const seen: string[] = [];
    expect((await worker.fetch(new Request("https://photonmountain.co/no-such-page/"), env(true, seen))).status).toBe(404);
    expect(seen).toEqual(["/no-such-page/"]);
  });

  it("serves the server card, AI catalog, and RFC 9727 API catalog with exact media types", async () => {
    const card = await worker.fetch(new Request("https://photonmountain.co/mcp/server-card"), env());
    expect(card.headers.get("content-type")).toBe("application/mcp-server-card+json");
    expect((await card.json()).remotes[0].url).toBe("https://photonmountain.co/mcp");

    const wkCard = await worker.fetch(new Request("https://photonmountain.co/.well-known/mcp/server-card.json"), env());
    expect(wkCard.headers.get("content-type")).toBe("application/mcp-server-card+json");
    expect((await wkCard.json()).remotes[0].url).toBe("https://photonmountain.co/mcp");

    const cat = await worker.fetch(new Request("https://photonmountain.co/.well-known/ai-catalog.json"), env());
    expect(cat.headers.get("content-type")).toBe("application/ai-catalog+json");
    const catBody = await cat.json();
    expect(catBody.specVersion).toBe("0.9");
    expect(catBody.entries[0].url).toBe("https://photonmountain.co/mcp/server-card");

    const api = await worker.fetch(new Request("https://photonmountain.co/.well-known/api-catalog"), env());
    expect(api.headers.get("content-type")).toBe('application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"');
    expect(api.headers.get("link")).toBe('</.well-known/api-catalog>; rel="api-catalog"');
    expect((await api.json()).linkset[0].service[0].href).toBe("https://photonmountain.co/mcp");

    const apiHead = await worker.fetch(new Request("https://photonmountain.co/.well-known/api-catalog", { method: "HEAD" }), env());
    expect(apiHead.status).toBe(200);
    expect(apiHead.headers.get("link")).toBe('</.well-known/api-catalog>; rel="api-catalog"');
    expect(await apiHead.text()).toBe("");

    expect(card.headers.get("cache-control")).toBe("public, max-age=3600");
    const at = (method: string) => worker.fetch(new Request("https://photonmountain.co/mcp/server-card", { method }), env());
    expect((await at("OPTIONS")).status).toBe(204);
    expect((await at("POST")).status).toBe(405);
  });

  it("omits X-Robots-Tag on photonmountain.co apex and injects noindex on *.workers.dev", async () => {
    const apex = await call(env(), "/mcp", "photonmountain.co");
    expect(apex.status).toBe(200);
    expect(apex.headers.get("x-robots-tag")).toBeNull();

    const apexCard = await worker.fetch(new Request("https://photonmountain.co/.well-known/api-catalog"), env());
    expect(apexCard.headers.get("x-robots-tag")).toBeNull();

    const preview = await call(env(), "/mcp", "photon-mountain-site.coloradostartups.workers.dev");
    expect(preview.status).toBe(200);
    expect(preview.headers.get("x-robots-tag")).toBe("noindex");

    const previewCard = await worker.fetch(
      new Request("https://photon-mountain-site.coloradostartups.workers.dev/mcp/server-card"),
      env(),
    );
    expect(previewCard.headers.get("x-robots-tag")).toBe("noindex");
  });

  it("enforces stateless 2026 Streamable HTTP: GET HTML -> 303 /ai/, GET non-HTML -> 405 Allow: POST, bad Origin -> 403", async () => {
    const htmlGet = await worker.fetch(
      new Request("https://photonmountain.co/mcp", { method: "GET", headers: { accept: "text/html,application/xhtml+xml" } }),
      env(),
    );
    expect(htmlGet.status).toBe(303);
    expect(htmlGet.headers.get("location")).toBe("/ai/");
    expect(htmlGet.headers.get("x-robots-tag")).toBeNull();

    const nonHtmlGet = await worker.fetch(
      new Request("https://photonmountain.co/mcp", { method: "GET", headers: { accept: "application/json" } }),
      env(),
    );
    expect(nonHtmlGet.status).toBe(405);
    expect(nonHtmlGet.headers.get("allow")).toBe("POST");

    const badOrigin = await call(env(), "/mcp", "photonmountain.co", { origin: "https://evil.example" });
    expect(badOrigin.status).toBe(403);
  });

  it("answers 429 with its own headers when the rate limit says no", async () => {
    const res = await call(env(false));
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("60");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("answers 503 with its headers when the data files do not load, then 413 for an oversized body", async () => {
    const broken: Env = { ...env(), ASSETS: { fetch: async () => new Response("gone", { status: 500 }) } };
    const res = await call(broken);
    expect(res.status).toBe(503);
    expect(res.headers.get("retry-after")).toBe("60");
    const big = await worker.fetch(new Request("https://photonmountain.co/mcp", { method: "POST", headers: { "content-length": "20000" }, body: "x" }), env());
    expect(big.status).toBe(413);
  });

  it("serves the 11 MCP tools from the built data files, with the security headers", async () => {
    const seen: string[] = [];
    const res = await call(env(true, seen));
    expect(res.status).toBe(200);
    expect((await readRpc(res)).result?.tools).toHaveLength(11);
    expect(seen.sort()).toEqual(Object.keys(files).sort());
    for (const [k, v] of Object.entries(HEADERS)) expect(res.headers.get(k)).toBe(v);
    expect(res.headers.get("x-robots-tag")).toBeNull();
  });
});
