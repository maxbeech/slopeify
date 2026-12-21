// Read one lookup query: a street address, or a "lat, lon" pair in decimal degrees.
// Ported from soilnote (src/parse.js): the coordinate checks, the DMS detection and the coverage box.
// The batch CSV parsing is left out on purpose (the batch report is a different product).
import { MAX_QUERY } from "./defs";

export type ParsedQuery =
  | { kind: "coords"; lat: number; lon: number }
  | { kind: "address"; address: string }
  | { kind: "error"; message: string };

// A decimal degree: optional sign, up to three whole digits, optional fraction. One quantifier per part, so no input can make it slow.
const DEC = /^[+-]?\d{1,3}(?:\.\d+)?$/;
export const DMS_MESSAGE =
  "Coordinates must be decimal degrees, such as 35.5951, -82.5515. Degrees, minutes and seconds are not read.";

/** U.S. soil survey coverage, loosely: states, Puerto Rico, Hawaii, Alaska, Pacific territories. */
export const inCoverage = (lat: number, lon: number) => lat >= 13 && lat <= 72 && ((lon >= -180 && lon <= -64) || (lon >= 144 && lon <= 180));

/** Degrees, minutes and seconds: a degree sign, or only digits, marks and hemisphere letters with both N/S and E/W. */
export function looksLikeDms(text: string): boolean {
  const t = String(text);
  if (/[°′″]/.test(t)) return true;
  return t.length <= 80 && /^[\d\s.,'"+\-NSEWnsew]+$/.test(t) && /\d/.test(t) && /[NSns]/.test(t) && /[EWew]/.test(t);
}

export function parseCoords(latS: string, lonS: string): ParsedQuery {
  const a = String(latS).trim();
  const b = String(lonS).trim();
  if (a === "" || b === "") return { kind: "error", message: "Give both a latitude and a longitude." };
  if (!DEC.test(a) || !DEC.test(b))
    return { kind: "error", message: looksLikeDms(a) || looksLikeDms(b) ? DMS_MESSAGE : "The latitude and longitude could not be read as decimal degrees, such as 35.5951, -82.5515." };
  const lat = Number(a);
  const lon = Number(b);
  if (Math.abs(lat) > 90 && Math.abs(lon) <= 90)
    return { kind: "error", message: `The latitude and longitude look swapped. ${a} cannot be a latitude. Did you mean ${b}, ${a}?` };
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return { kind: "error", message: "The latitude or longitude is outside the valid range." };
  if (!inCoverage(lat, lon) && inCoverage(lon, lat))
    return { kind: "error", message: `The latitude and longitude look swapped. Latitude comes first. Did you mean ${b}, ${a}?` };
  if (!inCoverage(lat, lon)) return { kind: "error", message: "These coordinates are outside the area the U.S. soil survey covers." };
  return { kind: "coords", lat, lon };
}

export function parseQuery(raw: string): ParsedQuery {
  const q = String(raw ?? "").replace(/^\uFEFF/, "").replace(/\s+/g, " ").trim();
  if (!q) return { kind: "error", message: "Type a street address with the town and state, or a latitude and longitude." };
  if (q.length > MAX_QUERY) return { kind: "error", message: `That is longer than ${MAX_QUERY} characters, which is not a street address.` };
  // "35.5951, -82.5515" or "35.5951 -82.5515"
  const parts = q.split(/[,;\s]+/).filter(Boolean);
  if (parts.length === 2 && DEC.test(parts[0]) && DEC.test(parts[1]) && (parts[0].includes(".") || parts[1].includes("."))) return parseCoords(parts[0], parts[1]);
  if (looksLikeDms(q)) return { kind: "error", message: DMS_MESSAGE };
  if (q.length < 6 || !/[a-z]/i.test(q)) return { kind: "error", message: "Type a full street address, such as 120 11th Ave NE, Sibley, IA 51249." };
  return { kind: "address", address: q };
}
