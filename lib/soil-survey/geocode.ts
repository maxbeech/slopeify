// Address to coordinates with the U.S. Census Bureau geocoder (public, no key).
// Docs: https://geocoding.geo.census.gov/geocoder/Geocoding_Services_API.html (verified live 2026-12-21).
// Three outcomes, never blurred: a match, no match (it answered and found nothing), and an outage.
// An unmatched address is retried ONCE with unit, building and frontage-road tokens removed, and the retry
// is named on the report. Nothing is guessed beyond that: a ZIP centre is never used for a street address.
// Ported from soilnote (src/geocode.js); the state from addressComponents is new.
import { createTtlCache, type TtlCache } from "./cache";
import { CACHE_TTL_MS, GEOCODE_CACHE_MAX } from "./defs";

const BASE = "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress";
export const OUTAGE = "The Census address service did not answer.";
const UNIT = /\b(?:bldg|building|unit|ste|suite|apt|apartment|fl|floor|rm|room|lot|spc|space|trlr|trailer)\b\.?\s*#?\s*[a-z0-9-]*\s*$/i;
const HASH = /\s+#\s*[a-z0-9-]+\s*$/i;
const FRONTAGE = /\s+(?:svrd|sv rd|service rd|service road|frontage rd|frontage road)(?:\s+(?:nb|sb|eb|wb|n|s|e|w))?(?=\s*,|\s*$)/i;

/** Strip trailing unit-like tokens from the street part (before the first comma). Returns '' when nothing changed. */
export function simplifyAddress(raw: string): string {
  const s = String(raw || "").trim();
  const parts = s.split(",");
  let street = parts[0];
  let prev: string;
  do {
    prev = street;
    street = street.replace(HASH, "").replace(UNIT, "").replace(FRONTAGE, "").trim();
  } while (street !== prev);
  const out = [street, ...parts.slice(1)].join(",").replace(/\s+/g, " ").trim();
  return out && out !== s.replace(/\s+/g, " ") ? out : "";
}

export type GeocodeResult =
  | { status: "matched"; lat: number; lon: number; matched: string; state: string | null; via: string; candidates: number }
  | { status: "no_match"; message: string }
  | { status: "outage"; message: string };

type FetchImpl = (url: string, init?: RequestInit) => Promise<Response>;
interface Match {
  matchedAddress?: string;
  coordinates: { x: number; y: number };
  addressComponents?: { state?: string };
}

export function createGeocoder({
  fetchImpl = fetch,
  timeoutMs = 12000,
  clock = Date.now,
  cache = createTtlCache<GeocodeResult>({ ttlMs: CACHE_TTL_MS, max: GEOCODE_CACHE_MAX, clock }),
  budget,
}: { fetchImpl?: FetchImpl; timeoutMs?: number; clock?: () => number; cache?: TtlCache<GeocodeResult>; budget?: () => boolean } = {}) {
  async function ask(address: string): Promise<{ matches: Match[] } | { outage: string }> {
    const url = `${BASE}?benchmark=Public_AR_Current&format=json&address=${encodeURIComponent(address)}`;
    let lastErr = "no answer";
    for (let attempt = 0; attempt < 2; attempt++) {
      if (budget && !budget()) return { outage: `${OUTAGE} The allowance for this minute is used up.` };
      try {
        const r = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json" } });
        if (!r.ok) {
          lastErr = `HTTP ${r.status}`;
          continue;
        }
        const j = (await r.json()) as { result?: { addressMatches?: Match[] } } | null;
        const m = j?.result && Array.isArray(j.result.addressMatches) ? j.result.addressMatches : null;
        if (!m) {
          lastErr = "unreadable answer";
          continue;
        }
        return { matches: m };
      } catch (e) {
        lastErr = e instanceof Error && e.name === "TimeoutError" ? "timed out" : "network error";
      }
    }
    return { outage: `${OUTAGE} It gave: ${lastErr}.` };
  }

  const toPoint = (m: Match) => ({
    lat: Number(m.coordinates.y),
    lon: Number(m.coordinates.x),
    matched: String(m.matchedAddress || ""),
    state: /^[A-Z]{2}$/.test(String(m.addressComponents?.state || "")) ? String(m.addressComponents?.state) : null,
  });

  async function geocode(address: string): Promise<GeocodeResult> {
    const key = String(address).trim().toLowerCase().replace(/\s+/g, " ");
    const hit = cache.get(key);
    if (hit) return hit;
    let res: GeocodeResult;
    const first = await ask(address);
    if ("outage" in first) res = { status: "outage", message: first.outage };
    else if (first.matches.length) res = { status: "matched", via: "as entered", ...toPoint(first.matches[0]), candidates: first.matches.length };
    else {
      const alt = simplifyAddress(address);
      if (!alt) res = { status: "no_match", message: "The Census geocoder found no match for this address." };
      else {
        const second = await ask(alt);
        if ("outage" in second) res = { status: "outage", message: second.outage };
        else if (second.matches.length)
          res = { status: "matched", via: `with the unit or building removed (${alt})`, ...toPoint(second.matches[0]), candidates: second.matches.length };
        else res = { status: "no_match", message: "The Census geocoder found no match for this address, also with the unit or building removed." };
      }
    }
    if (res.status !== "outage") cache.set(key, res);
    return res;
  }
  return { geocode };
}

export type Geocoder = ReturnType<typeof createGeocoder>;
