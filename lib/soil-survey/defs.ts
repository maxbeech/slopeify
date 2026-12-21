// Constants for the soil lookup. One place for sources, limits and the NRCS rule names,
// so the API, the page, llms.txt and the tests cannot disagree.
// Ported from soilnote (src/defs.js), single-site parts only.

/** Looked-up addresses and NRCS rows are kept in memory this long. SSURGO is refreshed once a year, so a day is safe. */
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const GEOCODE_CACHE_MAX = 5000;
export const SDA_CACHE_MAX = 4000;

/** Fair use per visitor, and across the whole site per minute, for the two free public services we call. */
export const VISITOR_LIMIT = 20;
export const VISITOR_WINDOW_MS = 10 * 60 * 1000;
export const GLOBAL_PER_MINUTE = 600;

export const MAX_QUERY = 300;

export const SCREENING_NOTE =
  "Screening information from the USDA soil survey. It is not a site investigation, a perc test or a geotechnical report, and one point does not describe a whole lot.";

export interface Source {
  name: string;
  url: string;
}

export const SOURCES = {
  sda: { name: "USDA NRCS Soil Data Access (SSURGO)", url: "https://sdmdataaccess.sc.egov.usda.gov" },
  ssurgo: { name: "Soil Survey Geographic Database (SSURGO)", url: "https://www.nrcs.usda.gov/resources/data-and-reports/soil-survey-geographic-database-ssurgo" },
  wss: { name: "USDA Web Soil Survey", url: "https://websoilsurvey.nrcs.usda.gov" },
  census: { name: "U.S. Census Bureau Geocoder", url: "https://geocoding.geo.census.gov/geocoder/" },
  ibc1610: { name: "IBC Table 1610.1, lateral soil loads", url: "https://codes.iccsafe.org/s/IBC2024P1/chapter-16-structural-design/IBC2024P1-Ch16-Sec1610.1" },
  ibc1806: { name: "IBC Table 1806.2, presumptive load-bearing values", url: "https://codes.iccsafe.org/s/IBC2021P1/chapter-18-soils-and-foundations/IBC2021P1-Ch18-Sec1806.2" },
} satisfies Record<string, Source>;

/** The four NRCS engineering interpretations we read, with the muaggatt column that holds the dominant rating. */
export const USES = [
  { key: "septic", label: "Septic tank absorption fields", col: "engstafdcd", rule: "ENG - Septic Tank Absorption Fields" },
  { key: "slab", label: "Houses without basements", col: "engdwobdcd", rule: "ENG - Dwellings W/O Basements" }, // NRCS's own spelling, verified 2026-12-21
  { key: "basement", label: "Houses with basements", col: "engdwbdcd", rule: "ENG - Dwellings With Basements" },
  { key: "roads", label: "Local roads and streets", col: "englrsdcd", rule: "ENG - Local Roads and Streets" },
] as const;

export type UseKey = (typeof USES)[number]["key"];

export const RATINGS = ["Not limited", "Somewhat limited", "Very limited"] as const;
export type Rating = (typeof RATINGS)[number];

/** Depth windows (cm) used to pick the soil class a wall meets. Stated on the page. */
export const FOUNDATION_WINDOW_CM: [number, number] = [30, 90];
export const BACKFILL_WINDOW_CM: [number, number] = [0, 120];
/** Septic: the slowest layer in the top 150 cm (about 5 ft), the zone a drain field works in. */
export const SEPTIC_WINDOW_CM: [number, number] = [0, 150];
