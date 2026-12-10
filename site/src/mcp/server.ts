// The read-only MCP server at /mcp: 11 tools over the same record the pages and /data/ files carry.
// Stateless 2026 Streamable HTTP: createMcpHandler builds a fresh server for each request.
// Every answer names its source; site rows carry the OpenStreetMap credit their ODbL licence asks for.
import { McpServer, originValidationResponse } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import clocksFile from "../../../02_substance/clocks.json";
import type { ClockItem, Figure } from "../data/corridor";
import type { Anchor, Company, Site } from "../data/parse";
import { CS_REGIONS_URL, type CsRegion, csRegions as defaultCsRegions, regionRankLabel } from "../data/regions";
import { TOWNS, inTown, townStats } from "../lib/home";
import { SEGMENTS } from "../lib/light";
import { CATS } from "../lib/mapdata";

export const VERSION = "1.1.0";

export const TOOL_NAMES = [
  "search",
  "list_companies",
  "get_company",
  "list_anchors",
  "list_sites",
  "get_site",
  "get_figures",
  "list_clocks",
  "get_town",
  "region_activity",
  "network_regions",
] as const;

export interface McpRecord {
  companies: Company[];
  anchors: Anchor[];
  sites: Site[];
  figures: Figure[];
  clocks?: ClockItem[];
  csRegions?: CsRegion[];
}

/** Hosts the handler answers on; any other Host or browser Origin header is refused (DNS-rebinding guard). */
export const HOSTS = [
  "photonmountain.co",
  "www.photonmountain.co",
  "photon-mountain-site.coloradostartups.workers.dev",
  "localhost",
  "127.0.0.1",
  "[::1]",
];
const REPO = "https://github.com/Colorado-Startups/photon-mountain";
const OSM = "Site data © OpenStreetMap contributors, ODbL 1.0";
const RINGS = ["Core", "Ring", "Statewide", "Roots only"] as const;
const CLOCKS = ["today", "2026", "horizon"] as const;
const lower = (s: string) => s.toLowerCase();
const company = (c: Company) => ({ name: c.name, city: c.city, ring: c.ring, tie: c.tie, segment: c.segment, builds: c.builds, source: c.source?.url ?? null });
const anchor = (a: Anchor) => ({ name: a.name, city: a.city, relevance: a.relevance, source: a.source?.url ?? null });
const site = (s: Site) => ({ name: s.name, category: s.category, lat: s.lat, lon: s.lon, note: s.note });

function regionRow(r: CsRegion) {
  return {
    id: r.id,
    name: r.name,
    rank: r.activity.rank,
    totalRegions: r.activity.totalRegions,
    standing: regionRankLabel(r),
    score: r.activity.score,
    counts: r.counts,
    asOf: r.activity.asOf,
    cities: r.cities,
    siteUrl: r.siteUrl,
    mcpUrl: r.mcpUrl,
  };
}

/** What each tool returns, as plain data. Exported so the tests can read it without the protocol. */
export function tools(r: McpRecord) {
  const clocks = r.clocks ?? (clocksFile.items as ClockItem[]);
  const regions = [...(r.csRegions ?? defaultCsRegions)].sort((a, b) => a.activity.rank - b.activity.rank);

  return {
    search(query: string, limit = 10) {
      const q = lower(query.trim());
      const hit = (...fields: string[]) => fields.some((f) => lower(f).includes(q));
      const rows = [
        ...r.anchors.filter((a) => hit(a.name, a.city, a.relevance)).map((a) => ({ kind: "research anchor", ...anchor(a) })),
        ...r.companies.filter((c) => hit(c.name, c.city, c.builds, c.segment)).map((c) => ({ kind: "company", ...company(c) })),
        ...r.sites.filter((s) => hit(s.name, s.category, s.note)).map((s) => ({ kind: "map site", ...site(s), credit: OSM })),
      ];
      return { query, total: rows.length, results: rows.slice(0, limit) };
    },
    listCompanies(f: { town?: string; segment?: string; ring?: string }) {
      const seg = SEGMENTS.find((s) => s.short === f.segment);
      const rows = r.companies.filter((c) => (!f.town || inTown(c.city, f.town)) && (!seg || c.segment.startsWith(seg.prefix)) && (!f.ring || c.ring === f.ring));
      return { count: rows.length, companies: rows.map(company) };
    },
    getCompany(name: string) {
      const c = r.companies.find((x) => lower(x.name) === lower(name.trim()));
      return c ? company(c) : null;
    },
    listAnchors(town?: string) {
      const rows = r.anchors.filter((a) => !town || inTown(a.city, town));
      return { count: rows.length, anchors: rows.map(anchor) };
    },
    listSites(category?: string) {
      const rows = r.sites.filter((s) => !category || s.category === category);
      return { count: rows.length, credit: OSM, sites: rows.map(site) };
    },
    getSite(name: string) {
      const s = r.sites.find((x) => lower(x.name) === lower(name.trim()));
      return s ? { ...site(s), credit: OSM } : null;
    },
    getFigures() {
      return { figures: r.figures.map((f) => ({ value: f.value, label: f.label, whose: f.whose, source: f.source, read: f.read, clock: f.clock })) };
    },
    listClocks(clock?: "today" | "2026" | "horizon") {
      const rows = clocks.filter((c) => !clock || c.clock === clock);
      return {
        count: rows.length,
        items: rows.map((c) => ({
          id: c.id,
          clock: c.clock,
          when: c.when,
          title: c.title,
          place: c.place,
          text: c.text,
          source: `${REPO}/blob/main/${c.doc}`,
          match: c.match,
        })),
      };
    },
    getTown(townName?: string) {
      const selected = townName ? TOWNS.filter((t) => lower(t.name) === lower(townName)) : TOWNS;
      return {
        towns: selected.map((t) => {
          const s = townStats(t, r.companies, r.anchors);
          return {
            name: t.name,
            role: t.role,
            clock: t.clock,
            companyCount: s.companies.length,
            anchorCount: s.anchors.length,
            anchors: s.anchors.map(anchor),
          };
        }),
      };
    },
    regionActivity() {
      const pm = regions.find((x) => x.id === "photon-mountain");
      if (!pm) throw new Error("data/cs-regions.json is missing photon-mountain");
      return {
        id: pm.id,
        name: pm.name,
        standing: regionRankLabel(pm),
        rank: pm.activity.rank,
        totalRegions: pm.activity.totalRegions,
        score: pm.activity.score,
        formula: pm.activity.formula,
        asOf: pm.activity.asOf,
        counts: pm.counts,
        geography: pm.geography,
        cities: pm.cities,
        nearby: pm.nearby,
        directoryUrl: CS_REGIONS_URL,
      };
    },
    networkRegions() {
      return {
        count: regions.length,
        directoryUrl: CS_REGIONS_URL,
        formula: regions[0]?.activity.formula ?? "Score = Startups + Investors + Upcoming Events + Non-Investor Resources",
        asOf: regions[0]?.activity.asOf ?? null,
        regions: regions.map(regionRow),
      };
    },
  };
}

const text = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 1) }] });
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const town = z.enum(TOWNS.map((t) => t.name) as [string, ...string[]]).optional().describe("One of the four core towns");

export function createServer(r: McpRecord): McpServer {
  const t = tools(r);
  const server = new McpServer(
    { name: "photon-mountain", version: VERSION },
    { instructions: "Photon Mountain is Colorado's Front Range corridor for computing with light: Boulder, Golden, Arvada and Denver. Cite a row's source link when it gives one. A company's tie says whether the town holds its headquarters or a facility. Figures carry a clock: today (operating now), 2026 (targeted this year) or horizon (later). Keep them apart. Regional activity rank (#1 of 6) and 4-way counts come from coloradostartups.org/regions/." },
  );
  server.registerTool("search", { title: "Search the record", description: "Find companies, research anchors and map sites by name, city or what they build.", annotations: readOnly,
    inputSchema: z.object({ query: z.string().min(2).max(100), limit: z.number().int().min(1).max(50).optional() }) },
    async ({ query, limit }) => text(t.search(query, limit)));
  server.registerTool("list_companies", { title: "List companies", description: "Companies on the roster, filtered by town, what they build, or ring (Core and Ring are the corridor).", annotations: readOnly,
    inputSchema: z.object({ town, segment: z.enum(SEGMENTS.map((s) => s.short) as [string, ...string[]]).optional(), ring: z.enum(RINGS).optional() }) },
    async (f) => text(t.listCompanies(f)));
  server.registerTool("get_company", { title: "Get one company", description: "One company on the roster by its exact name, with city, ring, tie, segment and source.", annotations: readOnly,
    inputSchema: z.object({ name: z.string().min(2).max(120) }) },
    async ({ name }) => {
      const c = t.getCompany(name);
      return c ? text(c) : { ...text({ error: `No company named "${name}". Try the search tool.` }), isError: true };
    });
  server.registerTool("list_anchors", { title: "List research anchors", description: "The labs, universities and institutions that anchor the corridor, optionally in one town.", annotations: readOnly,
    inputSchema: z.object({ town }) },
    async ({ town }) => text(t.listAnchors(town)));
  server.registerTool("list_sites", { title: "List map sites", description: "The sites on the corridor map, optionally in one category.", annotations: readOnly,
    inputSchema: z.object({ category: z.enum(CATS.map((c) => c.id) as [string, ...string[]]).optional() }) },
    async ({ category }) => text(t.listSites(category)));
  server.registerTool("get_site", { title: "Get one map site", description: "One map site by its exact name, with its coordinates and note.", annotations: readOnly,
    inputSchema: z.object({ name: z.string().min(2).max(120) }) },
    async ({ name }) => {
      const s = t.getSite(name);
      return s ? text(s) : { ...text({ error: `No site named "${name}". Try the search tool.` }), isError: true };
    });
  server.registerTool("get_figures", { title: "Get the headline figures", description: "The headline figures, each with whose figure it is, its source, the date it was read, and its clock.", annotations: readOnly },
    async () => text(t.getFigures()));
  server.registerTool("list_clocks", { title: "List timeline clocks", description: "Corridor milestones separated into today (operating), 2026 (targeted) and horizon (emerging).", annotations: readOnly,
    inputSchema: z.object({ clock: z.enum(CLOCKS).optional().describe("Filter to today, 2026 or horizon") }) },
    async ({ clock }) => text(t.listClocks(clock)));
  server.registerTool("get_town", { title: "Get core town details", description: "Role, clock, company count, anchor count and anchor institutions for Boulder, Golden, Arvada and Denver.", annotations: readOnly,
    inputSchema: z.object({ town }) },
    async ({ town }) => text(t.getTown(town)));
  server.registerTool("region_activity", { title: "Get Photon Mountain CS rank and 4-way KPIs", description: "Photon Mountain's #1 of 6 Colorado Startups standing, activity score, 4-way counts and geography.", annotations: readOnly },
    async () => text(t.regionActivity()));
  server.registerTool("network_regions", { title: "List all 6 Colorado Startups regions", description: "All six Colorado Startups regions ranked #1 to #6 by verifiable activity, with 4-way counts and URLs.", annotations: readOnly },
    async () => text(t.networkRegions()));
  return server;
}

function allowedHostsFor(requestUrl: URL): string[] {
  const host = requestUrl.hostname.toLowerCase();
  if (host.endsWith(".workers.dev") && !HOSTS.includes(host)) return [...HOSTS, host];
  return HOSTS;
}

/** The /mcp handler for one record. Public, read-only and keyless, enforcing stateless 2026 Streamable HTTP:
 * GET HTML -> 303 /ai/, GET non-HTML -> 405 Allow: POST, bad Origin -> 403, POST -> JSON-RPC. */
export function mcpHandler(r: McpRecord) {
  return {
    async fetch(request: Request): Promise<Response> {
      const requestUrl = new URL(request.url);
      const accept = request.headers.get("accept") ?? "";
      if (request.method === "GET" && accept.includes("text/html")) {
        return new Response(null, { status: 303, headers: { location: "/ai/" } });
      }
      const allowed = allowedHostsFor(requestUrl);
      const originRejected = originValidationResponse(request, allowed);
      if (originRejected) return originRejected;
      if (request.method === "GET") {
        return Response.json(
          { jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed." }, id: null },
          { status: 405, headers: { allow: "POST" } },
        );
      }
      const handler = createMcpHandler(() => createServer(r), {
        route: "/mcp",
        allowedHostnames: allowed,
        allowedOriginHostnames: allowed,
        responseMode: "json",
      });
      const res = await handler.fetch(request);
      if (res.status === 405 && !res.headers.has("allow")) {
        const out = new Response(res.body, res);
        out.headers.set("allow", "POST");
        return out;
      }
      return res;
    },
  };
}
