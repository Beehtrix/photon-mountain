// Colorado Startups region activity synced from https://coloradostartups.org/data/regions.json
// into data/cs-regions.json at build time.
import rawRegions from "../../../data/cs-regions.json";

export interface CsRegionCounts {
  startups: number;
  investors: number;
  events: number;
  resources: number;
}

export interface CsRegionActivity {
  rank: number;
  totalRegions: number;
  score: number;
  formula: string;
  asOf: string;
}

export interface CsRegionGeography {
  areaSqMi: number;
  spanMi: number;
  vsSiliconValley: number;
  roads: string[];
}

export interface CsRegion {
  id: string;
  name: string;
  summary: string;
  url: string;
  cities: string[];
  nearby: string[];
  resources: string[];
  siteUrl: string;
  repoUrl: string;
  boardUrl: string;
  mcpUrl: string;
  counts: CsRegionCounts;
  activity: CsRegionActivity;
  geography: CsRegionGeography;
}

const list = (Array.isArray(rawRegions) ? rawRegions : (rawRegions as { regions: CsRegion[] }).regions) as CsRegion[];

export const csRegions: CsRegion[] = [...list].sort((a, b) => a.activity.rank - b.activity.rank);

export const photonMountainRegion: CsRegion = (() => {
  const found = csRegions.find((r) => r.id === "photon-mountain");
  if (!found) throw new Error("data/cs-regions.json is missing photon-mountain");
  return found;
})();

export const CS_REGIONS_URL = "https://coloradostartups.org/regions/";
export const CS_REGIONS_DATA_URL = "https://coloradostartups.org/data/regions.json";

export function regionRankLabel(region: CsRegion = photonMountainRegion): string {
  return `#${region.activity.rank} of ${region.activity.totalRegions}`;
}
