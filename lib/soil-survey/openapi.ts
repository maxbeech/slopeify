// Machine-readable description of the soil lookup API, built from the same constants the handler uses.
import { SITE } from "../site";
import { API_VERSION } from "./api";
import { VISITOR_LIMIT, VISITOR_WINDOW_MS, SOURCES } from "./defs";

export function soilOpenApi() {
  const err = {
    type: "object",
    properties: { error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" } }, required: ["code", "message"] } },
  };
  return {
    openapi: "3.1.0",
    info: {
      title: `${SITE.name} soil lookup API`,
      version: API_VERSION,
      description:
        `Plain-language soil reading for a U.S. address or point from the USDA NRCS soil survey (SSURGO), with the soil classes a retaining wall calculator needs. ` +
        `Free, no key. Fair use: ${VISITOR_LIMIT} requests per ${VISITOR_WINDOW_MS / 60000} minutes per client. Screening data, not a site investigation.`,
      contact: { email: SITE.contactEmail },
      "x-pricing": { plan: "free", priceUsd: 0, limit: { requests: VISITOR_LIMIT, windowSeconds: VISITOR_WINDOW_MS / 1000 } },
      "x-sources": Object.values(SOURCES),
    },
    servers: [{ url: SITE.url }],
    paths: {
      "/api/soil": {
        get: {
          operationId: "lookupSoil",
          summary: "Soil reading for one address or point",
          parameters: [
            { name: "q", in: "query", schema: { type: "string", maxLength: 300 }, description: "Street address with town and state, or 'lat, lon' in decimal degrees", example: "120 11th Ave NE, Sibley, IA 51249" },
            { name: "lat", in: "query", schema: { type: "number" }, description: "Latitude in decimal degrees (use with lon instead of q)" },
            { name: "lon", in: "query", schema: { type: "number" }, description: "Longitude in decimal degrees" },
            { name: "sandbox", in: "query", schema: { type: "string", enum: ["1"] }, description: "Return a real recorded response without calling USDA or the Census. Does not count toward the limit." },
          ],
          responses: {
            "200": {
              description:
                "A lookup result. status is one of reported, partial, unrated, no_map_unit, outside_us, not_located. Only reported and partial carry soil ratings; calculator is present when NRCS gives a USCS class.",
              headers: { "X-RateLimit-Limit": { schema: { type: "integer" } }, "X-RateLimit-Remaining": { schema: { type: "integer" } } },
              content: { "application/json": { example: { query: "120 11th Ave NE, Sibley, IA 51249", status: "reported", soil: { mapUnit: { mukey: "410180", name: "Primghar silty clay loam, 0 to 2 percent slopes", surveyDate: "2026-09-08" }, wall: { foundation: { uscs: "CH", soilId: "fat-clay" } } }, calculator: { url: "/?h=4&...&mu=410180" }, sources: [SOURCES.sda] } } },
            },
            "400": { description: "bad_input: missing or unreadable query", content: { "application/json": { schema: err } } },
            "429": { description: "rate_limited: fair-use limit reached; see Retry-After", content: { "application/json": { schema: err } } },
            "502": { description: "upstream_unavailable: the Census geocoder or NRCS Soil Data Access did not answer; upstream names which", content: { "application/json": { schema: err } } },
          },
        },
      },
    },
  };
}
