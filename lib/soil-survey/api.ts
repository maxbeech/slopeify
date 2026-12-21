// The soil lookup HTTP contract, independent of Next.js so the tests can drive it directly.
// GET /api/soil?q=<address or "lat, lon">  |  ?lat=..&lon=..  |  ?sandbox=1
// A lookup that finds nothing is still a 200 with a status, because "no map unit here" is a real answer.
// Errors are { error: { code, message } } with the HTTP status that matches.
import { captureServerError, captureServerMessage } from "../observability";
import { GLOBAL_PER_MINUTE, VISITOR_LIMIT, VISITOR_WINDOW_MS } from "./defs";
import { createGeocoder, type Geocoder } from "./geocode";
import { perMinute } from "./cache";
import { lookupSoil, type LookupResult } from "./lookup";
import { clientKey, createLimiter, type Limiter } from "./ratelimit";
import { createSda, type Sda } from "./sda";
import sandboxFixture from "./sandbox.json";

export const API_VERSION = "2026-12-21";

export interface SoilApiDeps {
  geocoder: Geocoder;
  sda: Sda;
  limiter: Limiter;
  today: () => string;
}

let shared: SoilApiDeps | null = null;
/** One set of caches and limits per server process. */
export function defaultDeps(): SoilApiDeps {
  if (!shared)
    shared = {
      geocoder: createGeocoder({ budget: perMinute(1200) }),
      sda: createSda({ budget: perMinute(1200) }),
      limiter: createLimiter({ limit: VISITOR_LIMIT, windowMs: VISITOR_WINDOW_MS, globalPerMinute: GLOBAL_PER_MINUTE }),
      today: () => new Date().toISOString().slice(0, 10),
    };
  return shared;
}

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "X-Soil-Api-Version": API_VERSION, "Access-Control-Allow-Origin": "*", ...headers },
  });

export const errorBody = (code: string, message: string) => ({ error: { code, message } });

const UPSTREAM: Partial<Record<LookupResult["status"], string>> = {
  geocoder_unavailable: "census_geocoder",
  soil_service_unavailable: "nrcs_soil_data_access",
};

export async function handleSoilRequest(req: Request, deps: SoilApiDeps = defaultDeps()): Promise<Response> {
  const url = new URL(req.url);
  const p = url.searchParams;

  if (p.get("sandbox") === "1" || p.get("sandbox") === "true") {
    // A real response recorded on the date it carries, so integrators can build without spending the shared allowance.
    return json({ sandbox: true, recordedOn: sandboxFixture.retrievedOn, ...sandboxFixture }, 200, { "Cache-Control": "public, max-age=86400" });
  }

  const lat = p.get("lat");
  const lon = p.get("lon");
  const q = lat !== null || lon !== null ? `${lat ?? ""}, ${lon ?? ""}` : (p.get("q") ?? p.get("address") ?? "");
  if (!q.trim()) return json(errorBody("bad_input", "Pass q (a street address or 'lat, lon') or lat and lon."), 400);

  const gate = deps.limiter(clientKey(req.headers));
  const rate = { "X-RateLimit-Limit": String(deps.limiter.limit), "X-RateLimit-Remaining": String(gate.remaining) };
  if (!gate.ok)
    return json(errorBody("rate_limited", `Fair-use limit reached: ${VISITOR_LIMIT} lookups per ${VISITOR_WINDOW_MS / 60000} minutes. Try again in ${gate.retryAfterS} seconds.`), 429, {
      ...rate,
      "Retry-After": String(gate.retryAfterS),
    });

  let result: LookupResult;
  try {
    result = await lookupSoil(q, { geocoder: deps.geocoder, sda: deps.sda, today: deps.today() });
  } catch (err) {
    captureServerError(err, { scope: "soil_lookup" });
    return json(errorBody("internal_error", "The soil lookup failed on our side. It has been logged."), 500, rate);
  }

  if (result.status === "bad_input") return json({ ...errorBody("bad_input", result.message), result }, 400, rate);
  const upstream = UPSTREAM[result.status];
  if (upstream) {
    captureServerMessage("Soil lookup upstream did not answer", { scope: "soil_lookup", upstream, status: result.status });
    return json({ ...errorBody("upstream_unavailable", result.message), upstream, result }, 502, { ...rate, "Retry-After": "60" });
  }
  // A located answer is stable for a day (SSURGO changes once a year); a not-found address may be a typo the visitor fixes.
  const cache = result.soil ? "public, max-age=3600, s-maxage=86400" : "public, max-age=300";
  return json(result, 200, { ...rate, "Cache-Control": cache });
}
