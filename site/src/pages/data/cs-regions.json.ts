import type { APIRoute } from "astro";
import { CS_REGIONS_DATA_URL, csRegions } from "../../data/regions";

export const GET: APIRoute = () =>
  Response.json({ source: CS_REGIONS_DATA_URL, license: "CC-BY-4.0", regions: csRegions });
