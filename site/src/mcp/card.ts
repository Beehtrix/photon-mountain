// Discovery for /mcp, per the MCP Server Card extension (SEP-2127), AI Catalog, and RFC 9727 API Catalog.
// Served both by the Worker (dynamic origin) and as static files under /.well-known/.
import { VERSION } from "./server";

export const CARD_TYPE = "application/mcp-server-card+json";
export const CATALOG_TYPE = "application/ai-catalog+json";
export const API_CATALOG_TYPE = 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"';

export function serverCard(origin: string) {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: "co.photonmountain/corridor",
    version: VERSION,
    title: "Photon Mountain",
    description: "Companies, labs, map sites, sourced figures and CS rank for Colorado's photonics corridor.",
    websiteUrl: `${origin}/`,
    repository: { source: "github", url: "https://github.com/Colorado-Startups/photon-mountain" },
    remotes: [{ type: "streamable-http", url: `${origin}/mcp`, supportedProtocolVersions: ["2025-06-18", "2025-11-25"] }],
  };
}

export function aiCatalog(origin: string) {
  return { specVersion: "0.9", entries: [{ identifier: "urn:air:photonmountain.co:mcp:corridor", type: CARD_TYPE, url: `${origin}/mcp/server-card` }] };
}

export function apiCatalog(origin: string) {
  return {
    linkset: [
      {
        anchor: `${origin}/`,
        "service-desc": [
          { href: `${origin}/llms.txt`, type: "text/markdown" },
          { href: `${origin}/llms-full.txt`, type: "text/markdown" },
          { href: `${origin}/.well-known/ai-catalog.json`, type: CATALOG_TYPE },
          { href: `${origin}/.well-known/mcp/server-card.json`, type: CARD_TYPE },
          { href: `${origin}/mcp/server-card`, type: CARD_TYPE },
        ],
        service: [{ href: `${origin}/mcp` }],
        "service-doc": [{ href: `${origin}/ai/`, type: "text/html" }],
        item: [
          { href: `${origin}/data/companies.json`, type: "application/json" },
          { href: `${origin}/data/companies.csv`, type: "text/csv" },
          { href: `${origin}/data/anchors.json`, type: "application/json" },
          { href: `${origin}/data/figures.json`, type: "application/json" },
          { href: `${origin}/data/sites.json`, type: "application/json" },
          { href: `${origin}/data/corridor.geojson`, type: "application/geo+json" },
          { href: `${origin}/data/cs-regions.json`, type: "application/json" },
        ],
      },
    ],
  };
}
