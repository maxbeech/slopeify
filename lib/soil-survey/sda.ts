// USDA NRCS Soil Data Access (SDA): the public SQL query service over the national SSURGO soil survey.
// Endpoint and table names verified live on 2026-12-21: https://sdmdataaccess.sc.egov.usda.gov
// The point is matched to a map unit with SDA's own point-in-polygon function. Everything else is read
// from NRCS tables as published: mapunit, legend + sacatalog (survey area and its data date), muaggatt
// (NRCS's pre-aggregated map unit attributes), component + cointerp (ratings and their reasons), and
// chorizon + chunified + chtexturegrp (horizon depths, USCS class, texture, Ksat, shrink-swell).
// A value NRCS leaves blank comes back as null and stays null. It is never turned into 0 or "none".
// Ported from soilnote (src/sda.js); the horizon query is new for the wall hand-off.
import { createTtlCache } from "./cache";
import { CACHE_TTL_MS, SDA_CACHE_MAX, USES } from "./defs";

export const SDA_URL = "https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest";

export class SdaError extends Error {}

export type Row = Record<string, string | null>;
type FetchImpl = (url: string, init?: RequestInit) => Promise<Response>;

const ruleList = USES.map((u) => `'${u.rule}'`).join(",");
/** Keys are interpolated into SQL, so only digit strings are ever let through. */
export const safeKey = (k: unknown) => /^\d{1,12}$/.test(String(k));

export interface Sda {
  query(sql: string): Promise<Row[]>;
  mukeysAt(lat: number, lon: number): Promise<string[]>;
  unit(mukey: string): Promise<Row | null>;
  components(mukey: string): Promise<Row[]>;
  horizons(mukey: string): Promise<Row[]>;
}

export function createSda({
  fetchImpl = fetch,
  timeoutMs = 20000,
  budget,
  clock = Date.now,
}: { fetchImpl?: FetchImpl; timeoutMs?: number; budget?: () => boolean; clock?: () => number } = {}): Sda {
  const cache = createTtlCache<Row[]>({ ttlMs: CACHE_TTL_MS, max: SDA_CACHE_MAX, clock });

  async function query(sql: string): Promise<Row[]> {
    let last = "no answer";
    for (let attempt = 0; attempt < 2; attempt++) {
      if (budget && !budget()) throw new SdaError("The soil service allowance for this minute is used up. Try again in a minute.");
      try {
        const r = await fetchImpl(SDA_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ format: "JSON+COLUMNNAME", query: sql }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!r.ok) {
          last = `HTTP ${r.status}`;
          continue;
        }
        const j = (await r.json()) as { Table?: (string | null)[][] } | null;
        if (!j || !j.Table) return []; // SDA answers with no Table when a query returns no rows
        const [head, ...rows] = j.Table;
        return rows.map((row) => Object.fromEntries(head.map((h, i) => [String(h), row[i] === undefined ? null : row[i]])));
      } catch (e) {
        last = e instanceof Error && e.name === "TimeoutError" ? "timed out" : "network error";
      }
    }
    throw new SdaError(`The USDA soil service did not answer (${last}).`);
  }

  async function cached(key: string, sql: () => string): Promise<Row[]> {
    const hit = cache.get(key);
    if (hit) return hit;
    const rows = await query(sql());
    cache.set(key, rows);
    return rows;
  }

  return {
    query,
    async mukeysAt(lat, lon) {
      const pt = `POINT(${lon.toFixed(6)} ${lat.toFixed(6)})`;
      const rows = await cached(`pt:${pt}`, () => `SELECT k.mukey FROM SDA_Get_Mukey_from_intersection_with_WktWgs84('${pt}') k`);
      return [...new Set(rows.map((r) => String(r.mukey)).filter(safeKey))].sort((a, b) => Number(a) - Number(b));
    },
    async unit(mukey) {
      if (!safeKey(mukey)) return null;
      const rows = await cached(
        `mu:${mukey}`,
        () =>
          `SELECT mu.mukey, mu.musym, mu.muname, mu.farmlndcl, l.areasymbol, l.areaname, sa.saverest, ma.slopegraddcp, ma.brockdepmin, ma.wtdepannmin, ma.flodfreqdcd, ma.pondfreqprs, ma.drclassdcd, ma.hydgrpdcd, ma.hydclprs, ma.engstafdcd, ma.engdwbdcd, ma.engdwobdcd, ma.englrsdcd FROM mapunit mu INNER JOIN legend l ON l.lkey = mu.lkey INNER JOIN sacatalog sa ON sa.areasymbol = l.areasymbol LEFT JOIN muaggatt ma ON ma.mukey = mu.mukey WHERE mu.mukey = ${mukey}`,
      );
      return rows[0] ?? null;
    },
    async components(mukey) {
      if (!safeKey(mukey)) return [];
      return cached(
        `co:${mukey}`,
        () =>
          `SELECT c.cokey, c.compname, c.comppct_r, c.majcompflag, c.drainagecl, c.hydgrp, c.taxclname, c.frostact, c.corcon, c.corsteel, ci.mrulename, ci.ruledepth, ci.interphrc, ci.interphr, ci.rulename FROM component c LEFT JOIN cointerp ci ON ci.cokey = c.cokey AND ci.mrulename IN (${ruleList}) AND ci.ruledepth <= 1 WHERE c.mukey = ${mukey} ORDER BY c.comppct_r DESC, c.cokey`,
      );
    },
    async horizons(mukey) {
      if (!safeKey(mukey)) return [];
      return cached(
        `hz:${mukey}`,
        () =>
          `SELECT c.cokey, h.chkey, h.hzname, h.hzdept_r, h.hzdepb_r, h.ksat_r, h.lep_r, h.ll_r, h.pi_r, h.claytotal_r, u.unifiedcl, u.rvindicator AS urv, tg.texdesc FROM component c INNER JOIN chorizon h ON h.cokey = c.cokey LEFT JOIN chunified u ON u.chkey = h.chkey LEFT JOIN chtexturegrp tg ON tg.chkey = h.chkey AND tg.rvindicator = 'Yes' WHERE c.mukey = ${mukey} AND c.majcompflag = 'Yes' ORDER BY c.cokey, h.hzdept_r`,
      );
    },
  };
}
