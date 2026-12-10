import { describe, expect, it } from "vitest";
import { anchors, clocks, companies, figures, sites } from "../data/corridor";
import { csRegions } from "../data/regions";
import { readRpc } from "./rpc";
import { TOOL_NAMES, mcpHandler, tools } from "./server";

const record = { companies, anchors, sites, figures, clocks, csRegions };
const t = tools(record);

describe("the MCP tools", () => {
  it("search finds a lab, a company and a site, and caps the list", () => {
    expect(t.search("NIST").results.some((x) => x.kind === "research anchor")).toBe(true);
    expect(t.search("laser").results.some((x) => x.kind === "company")).toBe(true);
    const all = t.search("ar", 3);
    expect(all.results).toHaveLength(3);
    expect(all.total).toBeGreaterThan(3);
  });

  it("lists what each filter says, and every site carries the OpenStreetMap credit", () => {
    const golden = t.listAnchors("Golden");
    expect(golden.count).toBeGreaterThan(0);
    for (const a of golden.anchors) expect(a.city).toMatch(/Golden/);
    expect(t.listCompanies({}).count).toBe(companies.length);
    for (const c of t.listCompanies({ ring: "Core" }).companies) expect(c.ring).toBe("Core");
    expect(t.listCompanies({}).companies.every((c) => typeof c.tie === "string")).toBe(true);
    expect(t.listCompanies({ segment: "Solar" }).count).toBeGreaterThan(0);
    expect(t.listSites().count).toBe(53);
    expect(t.listSites("National Lab").sites.every((s) => s.category === "National Lab")).toBe(true);
    expect(t.listSites().credit).toContain("OpenStreetMap");
  });

  it("gets one company and one site by name, any case, and nothing for an unknown name", () => {
    const firstSite = sites[0];
    expect(t.getSite(firstSite.name.toUpperCase())).toMatchObject({ name: firstSite.name, lat: firstSite.lat });
    expect(t.getSite("No Such Place")).toBeNull();

    const firstCo = companies[0];
    expect(t.getCompany(firstCo.name.toUpperCase())).toMatchObject({ name: firstCo.name, city: firstCo.city });
    expect(t.getCompany("No Such Company")).toBeNull();
  });

  it("gives every figure its owner, source, date and clock, and filters clocks and towns", () => {
    for (const f of t.getFigures().figures) {
      expect(f.source).toMatch(/^https:\/\//);
      expect(f.read).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(["today", "2026", "horizon"]).toContain(f.clock);
    }
    expect(t.listClocks().count).toBe(clocks.length);
    expect(t.listClocks("2026").items.every((x) => x.clock === "2026")).toBe(true);
    for (const item of t.listClocks().items) {
      expect(item.source).toMatch(/^https:\/\/github\.com\/Colorado-Startups\/photon-mountain\/blob\/main\//);
      expect(item.match.length).toBeGreaterThan(0);
    }
    expect(t.getTown().towns).toHaveLength(4);
    expect(t.getTown("Golden").towns[0]).toMatchObject({ name: "Golden" });
  });

  it("reports Photon Mountain #1 of 6 standing, 4-way KPIs, and all 6 Colorado Startups regions", () => {
    const activity = t.regionActivity();
    expect(activity.rank).toBe(1);
    expect(activity.totalRegions).toBe(6);
    expect(activity.standing).toBe("#1 of 6");
    expect(activity.counts.startups).toBeGreaterThan(0);
    expect(activity.directoryUrl).toBe("https://coloradostartups.org/regions/");

    const network = t.networkRegions();
    expect(network.count).toBe(6);
    expect(network.regions[0].id).toBe("photon-mountain");
  });
});

describe("the /mcp endpoint", () => {
  const handler = mcpHandler(record);
  const rpc = (body: object, host = "localhost", extraHeaders: Record<string, string> = {}) =>
    handler.fetch(new Request(`http://${host}/mcp`, {
      method: "POST",
      headers: { host, "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-11-25", ...extraHeaders },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, ...body }),
    }));

  it("initializes, lists the 11 read-only tools, and answers calls", async () => {
    const init = await rpc({ method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "1" } } });
    expect(init.status).toBe(200);
    expect((await readRpc(init)).result?.serverInfo.name).toBe("photon-mountain");

    const list = (await readRpc(await rpc({ method: "tools/list" }))) as { result: { tools: { name: string; annotations: { readOnlyHint: boolean } }[] } };
    const names = list.result.tools.map((x) => x.name).sort();
    expect(names).toEqual([...TOOL_NAMES].sort());
    expect(list.result.tools).toHaveLength(11);
    for (const tool of list.result.tools) expect(tool.annotations.readOnlyHint).toBe(true);

    const call = await readRpc(await rpc({ method: "tools/call", params: { name: "region_activity", arguments: {} } }));
    expect(JSON.parse(call.result?.content[0].text).standing).toBe("#1 of 6");
  });

  it("enforces GET redirects/405, Host check, and Origin check (403)", async () => {
    const badHost = await rpc({ method: "tools/list" }, "evil.example");
    expect(badHost.status).toBeGreaterThanOrEqual(400);

    const badOrigin = await rpc({ method: "tools/list" }, "localhost", { origin: "https://evil.example" });
    expect(badOrigin.status).toBe(403);

    const getHtml = await handler.fetch(new Request("http://localhost/mcp", { method: "GET", headers: { accept: "text/html" } }));
    expect(getHtml.status).toBe(303);
    expect(getHtml.headers.get("location")).toBe("/ai/");

    const getJson = await handler.fetch(new Request("http://localhost/mcp", { method: "GET", headers: { accept: "application/json" } }));
    expect(getJson.status).toBe(405);
    expect(getJson.headers.get("allow")).toBe("POST");
  });
});
