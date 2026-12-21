// One lookup, start to finish: read the query, locate it, read NRCS, interpret, and build the calculator hand-off.
// The single-site version of soilnote's runBatch (src/batch.js). Every outcome has its own status, so
// "nothing found" is never shown as a result and an outage is never shown as "nothing found".
import { DEFAULT_INPUTS } from "../design";
import { encodeInputs } from "../calc-url";
import { STATES } from "../states";
import { SCREENING_NOTE, SOURCES, type Source } from "./defs";
import type { Geocoder } from "./geocode";
import { interpret, type SoilReading } from "./interpret";
import { parseQuery } from "./parse";
import { SdaError, type Sda } from "./sda";

// A coarse "near US land the NRCS maps" box test (ported from soilnote src/regions.js). Southern Canada and
// northern Mexico fall inside the lower-48 box, which is why the wording for a point inside says "or outside the US".
const BOXES: [number, number, number, number][] = [
  [24.3, 49.6, -125.3, -66.7],
  [51.0, 71.6, -180, -129.0],
  [51.0, 55.0, 172.0, 180],
  [18.8, 22.4, -160.6, -154.7],
  [17.6, 18.7, -67.4, -64.5],
  [13.1, 20.7, 144.4, 146.2],
];
export const inUsRegions = (lat: number, lon: number) => BOXES.some(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d);

export type LookupStatus =
  | "reported"
  | "partial"
  | "unrated"
  | "no_map_unit"
  | "outside_us"
  | "not_located"
  | "bad_input"
  | "geocoder_unavailable"
  | "soil_service_unavailable";

export interface LookupResult {
  query: string;
  status: LookupStatus;
  message: string;
  location: { lat: number; lon: number; by: "census" | "coordinates"; matched: string | null; via: string | null; state: string | null } | null;
  soil: SoilReading | null;
  calculator: { url: string; backfillSoilId: string; foundationSoilId: string; stateSlug: string } | null;
  sources: Source[];
  retrievedOn: string;
  note: string;
}

const stateSlugFor = (abbr: string | null) => STATES.find((s) => s.abbr === abbr)?.slug ?? null;

/** The calculator link carries the chosen soils, the state, and where they came from (mu = map unit key, sq = query). */
export function calculatorLink(r: { backfillSoilId: string; foundationSoilId: string; stateSlug: string; mukey: string; query: string }) {
  const base = encodeInputs({ ...DEFAULT_INPUTS, backfillSoilId: r.backfillSoilId, foundationSoilId: r.foundationSoilId, stateSlug: r.stateSlug });
  // The address is deliberately left out: links get shared and page URLs reach analytics.
  return `/?${base}&${new URLSearchParams({ mu: r.mukey }).toString()}`;
}

export function summaryLine(s: SoilReading): string {
  const m = s.mapUnit;
  const head = `NRCS maps this point as ${m.name ?? "an unnamed map unit"}${m.symbol ? ` (map unit ${m.symbol})` : ""}, in the ${m.areaName ?? "local"} survey.`;
  if (s.status === "unrated") return `${head} NRCS gives no engineering ratings for it, which is usual for urban land, pits and water. A site visit is needed.`;
  const worst = s.uses.filter((u) => u.rating === "Very limited").map((u) => u.label.toLowerCase());
  return worst.length ? `${head} It is rated very limited for ${worst.join(", ")}.` : `${head} None of the four uses NRCS rates is very limited.`;
}

export async function lookupSoil(rawQuery: string, { geocoder, sda, today }: { geocoder: Geocoder; sda: Sda; today: string }): Promise<LookupResult> {
  const query = String(rawQuery ?? "").replace(/\s+/g, " ").trim();
  const base = { query, location: null, soil: null, calculator: null, retrievedOn: today, note: SCREENING_NOTE };
  const sources: Source[] = [SOURCES.sda, SOURCES.wss];
  const parsed = parseQuery(query);
  if (parsed.kind === "error") return { ...base, status: "bad_input", message: parsed.message, sources: [] };

  let location: NonNullable<LookupResult["location"]>;
  if (parsed.kind === "coords") {
    location = { lat: parsed.lat, lon: parsed.lon, by: "coordinates", matched: null, via: null, state: null };
  } else {
    sources.push(SOURCES.census);
    const g = await geocoder.geocode(parsed.address);
    if (g.status === "outage") return { ...base, status: "geocoder_unavailable", message: `${g.message} Try again in a minute, or paste the latitude and longitude instead.`, sources };
    if (g.status === "no_match")
      return { ...base, status: "not_located", message: `${g.message} Check the street number and the town, add the ZIP code, or paste the latitude and longitude.`, sources };
    location = { lat: g.lat, lon: g.lon, by: "census", matched: g.matched, via: g.via, state: g.state };
  }

  try {
    const keys = await sda.mukeysAt(location.lat, location.lon);
    if (!keys.length) {
      if (!inUsRegions(location.lat, location.lon))
        return { ...base, location, sources, status: "outside_us", message: "This point is outside the U.S. soil survey. NRCS maps U.S. land only." };
      return {
        ...base,
        location,
        sources,
        status: "no_map_unit",
        message: "The soil survey has no map unit at this point. It is usually open water, land not yet mapped, or a point just outside the U.S.",
      };
    }
    const [mukey, ...rest] = keys;
    const [unit, comps, hz, others] = await Promise.all([sda.unit(mukey), sda.components(mukey), sda.horizons(mukey), Promise.all(rest.map((k) => sda.unit(k)))]);
    if (!unit) return { ...base, location, sources, status: "no_map_unit", message: "NRCS returned a map unit key with no record behind it. Try a point a few metres away." };

    const soil = interpret(unit, comps, hz, others.filter((o): o is NonNullable<typeof o> => !!o));
    const state = location.state ?? (soil.mapUnit.areaSymbol ? soil.mapUnit.areaSymbol.slice(0, 2).toUpperCase() : null);
    location = { ...location, state };
    sources.push(SOURCES.ibc1610, SOURCES.ibc1806);

    let calculator: LookupResult["calculator"] = null;
    if (soil.wall.foundation || soil.wall.backfill) {
      const backfillSoilId = soil.wall.backfill?.soilId ?? soil.wall.foundation!.soilId;
      const foundationSoilId = soil.wall.foundation?.soilId ?? soil.wall.backfill!.soilId;
      const stateSlug = stateSlugFor(state) ?? DEFAULT_INPUTS.stateSlug;
      calculator = { backfillSoilId, foundationSoilId, stateSlug, url: calculatorLink({ backfillSoilId, foundationSoilId, stateSlug, mukey, query }) };
    }
    return { ...base, location, soil, calculator, sources, status: soil.status, message: summaryLine(soil) };
  } catch (e) {
    if (!(e instanceof SdaError)) throw e;
    return { ...base, location, sources, status: "soil_service_unavailable", message: `${e.message} Try again in a minute.` };
  }
}
