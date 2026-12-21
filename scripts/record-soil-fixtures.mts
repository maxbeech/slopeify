// Records real Census geocoder and NRCS Soil Data Access responses for a fixed list of places into
// test/fixtures/soil-real.json. Tests replay them, so a regression on real data does not depend on either
// service being up, and an unrecorded request fails loudly. Run: npx tsx scripts/record-soil-fixtures.mts
import { writeFileSync } from "node:fs";
import { createGeocoder } from "../lib/soil-survey/geocode.ts";
import { createSda } from "../lib/soil-survey/sda.ts";
import { lookupSoil } from "../lib/soil-survey/lookup.ts";

const responses: Record<string, { status: number; text: string }> = {};
const wrap = async (url: string, opts?: RequestInit) => {
  const r = await fetch(url, opts);
  const text = await r.text();
  responses[(opts?.body as string) || String(url)] = { status: r.status, text };
  return new Response(text, { status: r.status });
};

export const SITES = [
  { id: "sibley", q: "120 11th Ave NE, Sibley, IA 51249" }, // Primghar silty clay loam, CH/MH topsoil
  { id: "asheville", q: "35.5951, -82.5515" }, // coordinates, downtown Asheville: Urban land, unrated
  { id: "buncombe-forest", q: "35.6200, -82.4000" }, // forest soil with an OL topsoil (topsoil rule)
  { id: "orlando-sand", q: "28.4500, -81.5000" }, // Tavares fine sand, SP-SM
  { id: "texas-hill", q: "30.3000, -98.0000" }, // Brackett-Rock outcrop complex, bedrock at the surface
  { id: "ohio-floodplain", q: "40.0228, -80.8282" }, // soilnote's floodplain site (Nolin silt loam)
  { id: "gulf", q: "29.0, -88.0" }, // open water: no map unit
  { id: "nowhere", q: "9999 Nowhere Lane, Sibley, IA" }, // geocoder no match
  { id: "dallas", q: "32.9100, -96.6400" }, // Blackland Prairie clay, Dallas County TX
];

const geocoder = createGeocoder({ fetchImpl: wrap });
const sda = createSda({ fetchImpl: wrap });
const today = new Date().toISOString().slice(0, 10);
const out = [];
for (const s of SITES) {
  const r = await lookupSoil(s.q, { geocoder, sda, today });
  // The API's sandbox answer is the real Sibley lookup, recorded with its date.
  if (s.id === "sibley") writeFileSync(new URL("../lib/soil-survey/sandbox.json", import.meta.url), JSON.stringify(r, null, 1) + "\n");
  out.push({ id: s.id, q: s.q, status: r.status });
  const w = r.soil?.wall;
  console.log(
    `${s.id.padEnd(16)} ${r.status.padEnd(12)} ${r.soil?.mapUnit.name ?? r.message}\n` +
      `   found=${w?.foundation?.uscs ?? "-"}->${w?.foundation?.soilId ?? "-"} back=${w?.backfill?.uscs ?? "-"}->${w?.backfill?.soilId ?? "-"} ss=${w?.shrinkSwell ?? "-"} septic=${r.soil?.septic.rating ?? "-"} ksat=${r.soil?.septic.slowestKsatInHr ?? "-"} state=${r.location?.state ?? "-"} survey=${r.soil?.mapUnit.surveyDate ?? "-"}\n` +
      `   notes=${(r.soil?.notes ?? []).join(" | ")}\n   reasons=${(r.soil?.septic.reasons ?? []).map((x) => x.text).join("; ")}`,
  );
}
writeFileSync(new URL("../test/fixtures/soil-real.json", import.meta.url), JSON.stringify({ recordedOn: today, sites: out, responses }, null, 1));
