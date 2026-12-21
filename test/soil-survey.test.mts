// Soil lookup: ported from soilnote's tests (geocode, parse, real-data, ratelimit) and extended for the wall hand-off.
// Real NRCS Soil Data Access and Census geocoder responses, recorded on the date in the fixture, are replayed,
// so a change in a query shows up as an unrecorded request and fails. Re-record: npx tsx scripts/record-soil-fixtures.mts
import { readFileSync } from "node:fs";
import { createGeocoder, simplifyAddress } from "../lib/soil-survey/geocode.ts";
import { createSda } from "../lib/soil-survey/sda.ts";
import { lookupSoil, type LookupResult } from "../lib/soil-survey/lookup.ts";
import { parseQuery } from "../lib/soil-survey/parse.ts";
import { soilForUscs, shrinkSwellOf, wallSoilFrom, groupsOf } from "../lib/soil-survey/wall-soil.ts";
import { surveyIso, horizonsFor, ksatInPerHr } from "../lib/soil-survey/interpret.ts";
import { createLimiter, clientKey, ipBucket } from "../lib/soil-survey/ratelimit.ts";
import { handleSoilRequest, type SoilApiDeps } from "../lib/soil-survey/api.ts";
import { decodeSoilSource, encodeSoilSource, decodeInputs, rememberSoilQuery } from "../lib/calc-url.ts";

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.error(`  FAIL ${name} ${detail}`); }
}

const REAL = JSON.parse(readFileSync(new URL("./fixtures/soil-real.json", import.meta.url), "utf8")) as {
  recordedOn: string; sites: { id: string; q: string; status: string }[]; responses: Record<string, { status: number; text: string }>;
};
const replay = async (url: string, opts?: RequestInit) => {
  const hit = REAL.responses[(opts?.body as string) || String(url)];
  if (!hit) throw new Error("not recorded: " + String(opts?.body || url).slice(0, 160));
  return new Response(hit.text, { status: hit.status });
};
const tools = () => ({ geocoder: createGeocoder({ fetchImpl: replay }), sda: createSda({ fetchImpl: replay }) });
const today = REAL.recordedOn;
const results: Record<string, LookupResult> = {};
for (const s of REAL.sites) results[s.id] = await lookupSoil(s.q, { ...tools(), today });

console.log(`real data (recorded ${REAL.recordedOn})`);
for (const s of REAL.sites) check(`${s.id}: status ${s.status}`, results[s.id].status === s.status, `got ${results[s.id].status}`);

const sib = results.sibley;
check("sibley: Census match and state", sib.location?.by === "census" && sib.location.state === "IA", JSON.stringify(sib.location));
check("sibley: map unit is Primghar", /^Primghar silty clay loam/.test(sib.soil?.mapUnit.name ?? ""));
check("sibley: survey date read from M/D/YYYY", sib.soil?.mapUnit.surveyDate === "2026-09-08", String(sib.soil?.mapUnit.surveyDate));
check("sibley: foundation CH -> fat-clay", sib.soil?.wall.foundation?.uscs === "CH" && sib.soil.wall.foundation.soilId === "fat-clay");
check("sibley: shrink-swell high", sib.soil?.wall.shrinkSwell === "high");
check("sibley: septic very limited, slow water movement among reasons", sib.soil?.septic.rating === "Very limited" && sib.soil.septic.reasons.some((r) => /slow water movement/i.test(r.text)));
check("sibley: slowest Ksat converted to in/hr", sib.soil?.septic.slowestKsatInHr === ksatInPerHr(0.7) && sib.soil.septic.slowestKsat === 0.7, String(sib.soil?.septic.slowestKsat));
check("sibley: water table note in inches and cm", (sib.soil?.notes ?? []).some((n) => /12 in \(30 cm\)/.test(n)));
const url = new URLSearchParams((sib.calculator?.url ?? "").replace(/^\/\?/, ""));
check("sibley: calculator link sets soils, state and provenance", url.get("b") === "fat-clay" && url.get("f") === "fat-clay" && url.get("st") === "iowa" && url.get("mu") === "410180", sib.calculator?.url);
check("sibley: calculator link decodes in the calculator", decodeInputs(`?${url}`).foundationSoilId === "fat-clay" && decodeSoilSource(`?${url}`, null)?.mukey === "410180");
check("sibley: sources name NRCS, Census and the IBC tables", ["sdmdataaccess", "geocoding.geo.census.gov", "1610", "1806"].every((k) => sib.sources.some((s) => s.url.includes(k))));

const forest = results["buncombe-forest"];
check("forest: OL topsoil is skipped for backfill (topsoil rule)", forest.soil?.wall.backfill?.uscs === "SC" && forest.soil.wall.backfill.soilId === "clayey-sand", JSON.stringify(forest.soil?.wall.backfill));
check("forest: the skipped topsoil is still listed in the layers", forest.soil?.horizons[0]?.uscs === "OL");
check("forest: state taken from the NRCS survey area for a coordinate lookup", forest.location?.state === "NC" && forest.location.by === "coordinates");

const sand = results["orlando-sand"];
check("sand: SP-SM takes the conservative half (silty-sand)", sand.soil?.wall.foundation?.uscs === "SP-SM" && sand.soil.wall.foundation.soilId === "silty-sand");
check("sand: septic reasons include filtering capacity or seepage", (sand.soil?.septic.reasons ?? []).some((r) => /seepage|filtering/i.test(r.text)));

const hill = results["texas-hill"];
check("rock outcrop: bedrock at the surface is worded as such", (hill.soil?.notes ?? []).some((n) => /bedrock at the surface/.test(n)));

const dallas = results.dallas;
check("dallas: very high shrink-swell and fat clay", dallas.soil?.wall.shrinkSwell === "very high" && dallas.soil.wall.backfill?.soilId === "fat-clay");

check("dallas: H1 surface layer treated as topsoil, backfill from H2", dallas.soil?.wall.backfill?.horizon.startsWith("H2") === true, dallas.soil?.wall.backfill?.horizon);
check("regression: slab rating carries NRCS reasons (rule is 'ENG - Dwellings W/O Basements')", Object.values(results).some((r) => (r.soil?.uses.find((u) => u.key === "slab")?.reasons.length ?? 0) > 0));

const urban = results.asheville;
check("urban land: unrated, no soil pick, no calculator link", urban.status === "unrated" && urban.calculator === null && urban.soil?.wall.foundation === null);
check("water: no map unit and no soil", results.gulf.status === "no_map_unit" && results.gulf.soil === null);
check("bad address: not located, message says so", results.nowhere.status === "not_located" && /no match/i.test(results.nowhere.message));

const allProps = Object.values(results).filter((r) => r.soil).flatMap((r) => Object.values(r.soil!.props));
check("a value NRCS leaves blank stays null, never 0 or ''", allProps.includes(null) && !allProps.includes(""));
check("Urban land: no ratings shown as 'Not limited'", urban.soil?.uses.every((u) => u.rating === null) === true);

console.log("USCS mapping and classes");
check("groupsOf splits duals", JSON.stringify(groupsOf("SP-SM")) === '["SP","SM"]' && JSON.stringify(groupsOf("cl-ml")) === '["CL","ML"]');
check("GW -> gravel, SW -> sand", soilForUscs("GW", "foundation")?.id === "gravel" && soilForUscs("SW", "backfill")?.id === "sand");
check("GC -> clayey-sand (conservative neighbour)", soilForUscs("GC", "backfill")?.id === "clayey-sand");
check("CL-ML -> silt-clay", soilForUscs("CL-ML", "foundation")?.id === "silt-clay");
check("SC-SM backfill -> clayey-sand (higher lateral load wins)", soilForUscs("SC-SM", "backfill")?.id === "clayey-sand");
check("unknown or blank class -> null", soilForUscs(null, "foundation") === null && soilForUscs("Rock", "foundation") === null);
check("shrink-swell class boundaries", shrinkSwellOf(2.9) === "low" && shrinkSwellOf(3) === "moderate" && shrinkSwellOf(6) === "high" && shrinkSwellOf(9) === "high" && shrinkSwellOf(9.1) === "very high" && shrinkSwellOf(null) === null);
const organic = wallSoilFrom([{ name: "Oa", top: 20, bottom: 100, uscs: "PT", texture: "Muck", ksat: 10, lep: null }]);
check("organic layer at base depth is flagged, never picked", organic.organicAtBase && organic.foundation === null);
check("representative USCS wins over an alternative listed first", horizonsFor([
  { cokey: "1", chkey: "9", hzname: "Bt", hzdept_r: "20", hzdepb_r: "60", unifiedcl: "GC-GM", urv: "No ", ksat_r: "3", lep_r: "1", texdesc: "Loam" },
  { cokey: "1", chkey: "9", hzname: "Bt", hzdept_r: "20", hzdepb_r: "60", unifiedcl: "SC", urv: "Yes", ksat_r: "3", lep_r: "1", texdesc: "Loam" },
], "1")[0].uscs === "SC");
check("surveyIso rejects impossible dates", surveyIso("9/8/2026 6:18:20 AM") === "2026-09-08" && surveyIso("13/40/2025") === null && surveyIso(null) === null);

console.log("input parsing");
check("address passes", parseQuery("120 11th Ave NE, Sibley, IA 51249").kind === "address");
check("decimal pair with comma", (() => { const p = parseQuery("35.5951, -82.5515"); return p.kind === "coords" && p.lat === 35.5951; })());
check("decimal pair with space", parseQuery("35.5951 -82.5515").kind === "coords");
const swapped = parseQuery("-82.5515, 35.5951");
check("swapped lat/lon is explained", swapped.kind === "error" && /swapped/.test(swapped.message));
const dms = parseQuery("35°35'42\"N 82°33'5\"W");
check("degrees-minutes-seconds is refused with help", dms.kind === "error" && /decimal degrees/.test(dms.message));
check("outside coverage refused before any call", parseQuery("51.5072, -0.1276").kind === "error");
check("empty and too short refused", parseQuery("").kind === "error" && parseQuery("abc").kind === "error");
check("over 300 chars refused", parseQuery("a".repeat(301)).kind === "error");
check("simplifyAddress drops a suite only", /^500 Oak Ave, Reno/.test(simplifyAddress("500 Oak Ave Suite 12, Reno, NV 89501")));

console.log("upstream failures");
{
  let n = 0;
  const hit = { result: { addressMatches: [{ matchedAddress: "X", coordinates: { x: -93.6, y: 42.0 }, addressComponents: { state: "IA" } }] } };
  const g = createGeocoder({ fetchImpl: async () => (++n <= 2 ? new Response("", { status: 503 }) : new Response(JSON.stringify(hit))) });
  check("geocoder outage is reported", (await g.geocode("1 Main St Ames IA")).status === "outage");
  check("an outage is not cached", (await g.geocode("1 Main St Ames IA")).status === "matched");
  const down = createSda({ fetchImpl: async () => new Response("", { status: 500 }) });
  const r = await lookupSoil("35.5951, -82.5515", { geocoder: g, sda: down, today });
  check("NRCS down -> soil_service_unavailable, not 'no soil'", r.status === "soil_service_unavailable" && /did not answer/.test(r.message));
}

console.log("rate limit");
{
  const lim = createLimiter({ limit: 2, windowMs: 1000, globalPerMinute: 100 });
  check("first two pass", lim("a", 0).ok && lim("a", 1).ok);
  const third = lim("a", 2);
  check("third refused with a retry time", !third.ok && third.retryAfterS === 1);
  check("another visitor is unaffected", lim("b", 3).ok);
  check("window resets", lim("a", 1001).ok);
  const g = createLimiter({ limit: 50, globalPerMinute: 2 });
  check("global cap applies across visitors", g("x", 0).ok && g("y", 0).ok && !g("z", 0).ok);
  check("Helm7 client header preferred", clientKey(new Headers({ "x-helm7-client-ip": "203.0.113.9", "x-forwarded-for": "1.1.1.1" })) === "203.0.113.9");
  check("rightmost forwarded-for used otherwise", clientKey(new Headers({ "x-forwarded-for": "9.9.9.9, 198.51.100.7" })) === "198.51.100.7");
  check("junk header ignored", clientKey(new Headers({ "x-helm7-client-ip": "<script>" })) === "unknown");
  check("IPv6 addresses in one /64 share a bucket", ipBucket("2001:db8:aa:bb:1::7") === "2001:db8:aa:bb::/64" && ipBucket("2001:0db8:00aa:00bb:ffff:1:2:3") === "2001:db8:aa:bb::/64");
  check("different /64s are different buckets", ipBucket("2001:db8:aa:bc::1") !== ipBucket("2001:db8:aa:bb::1"));
  check("IPv4-mapped IPv6 unwraps to IPv4", ipBucket("::ffff:203.0.113.9") === "203.0.113.9");
  check("Helm7 IPv6 header is bucketed", clientKey(new Headers({ "x-helm7-client-ip": "2001:db8::1" })) === "2001:db8:0:0::/64");
}

console.log("API handler");
{
  const deps = (limit = 5): SoilApiDeps => ({ ...tools(), limiter: createLimiter({ limit }), today: () => today });
  const get = (qs: string, d = deps()) => handleSoilRequest(new Request(`https://www.slopeify.com/api/soil${qs}`), d);
  const empty = await get("");
  check("no query -> 400 bad_input", empty.status === 400 && (await empty.json()).error.code === "bad_input");
  const bad = await get("?q=abc");
  check("unreadable query -> 400 with message", bad.status === 400 && /street address/.test((await bad.json()).error.message));
  const ok = await get(`?q=${encodeURIComponent("120 11th Ave NE, Sibley, IA 51249")}`);
  const okBody = await ok.json();
  check("address -> 200 report", ok.status === 200 && okBody.status === "reported" && okBody.soil.mapUnit.mukey === "410180");
  check("rate headers and CORS present", ok.headers.get("X-RateLimit-Limit") === "5" && ok.headers.get("X-RateLimit-Remaining") === "4" && ok.headers.get("Access-Control-Allow-Origin") === "*");
  check("a located answer is cacheable for a day", /s-maxage=86400/.test(ok.headers.get("Cache-Control") ?? ""));
  const coords = await get("?lat=28.45&lon=-81.5");
  check("lat and lon params work", coords.status === 200 && (await coords.json()).soil.mapUnit.name.startsWith("Tavares"));
  const none = await get("?q=29.0,-88.0");
  check("nothing mapped is a 200 with a status, not an error", none.status === 200 && (await none.json()).status === "no_map_unit");
  const sandbox = await get("?sandbox=1", { ...deps(), sda: createSda({ fetchImpl: async () => { throw new Error("sandbox must not call NRCS"); } }) });
  const sb = await sandbox.json();
  check("sandbox returns the recorded real Sibley lookup", sandbox.status === 200 && sb.sandbox === true && sb.soil.mapUnit.mukey === "410180" && /^\d{4}-\d{2}-\d{2}$/.test(sb.recordedOn));
  const d1 = deps(1);
  await get("?q=29.0,-88.0", d1);
  const limited = await get("?q=29.0,-88.0", d1);
  check("over the limit -> 429 with Retry-After", limited.status === 429 && Number(limited.headers.get("Retry-After")) > 0 && (await limited.json()).error.code === "rate_limited");
  const outage = await get("?q=35.5951,-82.5515", { ...deps(), sda: createSda({ fetchImpl: async () => new Response("", { status: 503 }) }) });
  const ob = await outage.json();
  check("NRCS outage -> 502 naming the upstream", outage.status === 502 && ob.error.code === "upstream_unavailable" && ob.upstream === "nrcs_soil_data_access");
}

console.log("calculator soil source");
{
  const mem = new Map<string, string>();
  const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
  check("the URL carries the map unit only, never the address", encodeSoilSource({ mukey: "410180", query: "120 11th Ave NE, Sibley" }) === "&mu=410180");
  check("the address comes back from this tab's storage", (rememberSoilQuery("410180", "120 11th Ave NE, Sibley", store), decodeSoilSource("?h=4&mu=410180", store)?.query === "120 11th Ave NE, Sibley"));
  check("a shared link (no stored address) still names the map unit", (() => { const s2 = decodeSoilSource("?mu=410180", null); return s2?.mukey === "410180" && s2.query === null; })());
  check("an address passed in the URL is ignored", decodeSoilSource("?mu=1&sq=120 Main St", null)?.query === null);
  check("non-numeric map unit key rejected", decodeSoilSource("?mu=1;drop", store) === null);
  check("markup stripped from a stored query", (rememberSoilQuery("7", "<b>abc</b>", store), decodeSoilSource("?mu=7", store)?.query === "babc/b"));
  check("no source -> empty suffix", encodeSoilSource(null) === "");
  check("calculator link from a lookup has no address in it", !/sq=|Sibley|11th/i.test(sib.calculator?.url ?? "x"), sib.calculator?.url);
}

console.log("analytics redaction");
{
  const { redactUrl } = await import("../lib/openhelm-analytics.tsx");
  const red = redactUrl("https://www.slopeify.com/soil?q=120%2011th%20Ave%20NE&x=1");
  check("the /soil query never reaches analytics", !red.includes("11th") && red.includes("x=1"), red);
  check("lat, lon and sq are redacted too", !/lat=|lon=|sq=/.test(redactUrl("/?h=4&sq=abc&lat=1&lon=2")));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
