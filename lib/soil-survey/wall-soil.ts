// From NRCS horizon data to the soil classes the wall calculator already uses.
// The IBC values stay in lib/soil.ts (one source of truth); this file only picks an id, and says why.
import { SOILS, type SoilType } from "../soil";
import { BACKFILL_WINDOW_CM, FOUNDATION_WINDOW_CM } from "./defs";

export interface Horizon {
  name: string | null;
  top: number | null; // cm
  bottom: number | null; // cm
  uscs: string | null; // e.g. "CL", "SP-SM"
  texture: string | null;
  ksat: number | null; // micrometres per second
  lep: number | null; // linear extensibility, percent
}

/** USCS group symbol to a Slopeify soil id. GC is not in our table, so its conservative neighbour (SC) is used. */
const GROUP_TO_ID: Record<string, string> = {
  GW: "gravel",
  GP: "gravel",
  SW: "sand",
  SP: "sand",
  GM: "silty-gravel",
  SM: "silty-sand",
  GC: "clayey-sand",
  SC: "clayey-sand",
  ML: "silt-clay",
  CL: "silt-clay",
  CH: "fat-clay",
  MH: "fat-clay",
  OL: "fat-clay",
  OH: "fat-clay",
  PT: "fat-clay",
};
export const ORGANIC = new Set(["OL", "OH", "PT"]);

const byId = (id: string) => SOILS.find((s) => s.id === id) as SoilType;

/** Lateral load first, then lower bearing: the worse soil to have behind a wall. */
function worseBackfill(a: SoilType, b: SoilType) {
  if (a.efpActive !== b.efpActive) return a.efpActive > b.efpActive ? a : b;
  return a.bearing <= b.bearing ? a : b;
}
/** Lower bearing first, then higher lateral load: the worse soil to have under a base. */
function worseFoundation(a: SoilType, b: SoilType) {
  if (a.bearing !== b.bearing) return a.bearing < b.bearing ? a : b;
  return a.efpActive >= b.efpActive ? a : b;
}

/** Split "SP-SM", "CL-ML" or "SM, SC" into its group symbols, keeping only ones we know. */
export function groupsOf(uscs: string | null): string[] {
  return String(uscs ?? "")
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter((g) => g in GROUP_TO_ID);
}

/** A dual class takes the more conservative half, as IBC Table 1610.1 groups them. */
export function soilForUscs(uscs: string | null, purpose: "backfill" | "foundation"): SoilType | null {
  const groups = groupsOf(uscs);
  if (!groups.length) return null;
  const worse = purpose === "backfill" ? worseBackfill : worseFoundation;
  return groups.map((g) => byId(GROUP_TO_ID[g])).reduce(worse);
}

export function overlaps(h: Horizon, [lo, hi]: [number, number]) {
  if (h.top === null || h.bottom === null) return false;
  return h.top < hi && h.bottom > lo;
}

export type ShrinkSwell = "low" | "moderate" | "high" | "very high";
/** NRCS linear extensibility classes: under 3 low, 3 to 6 moderate, 6 to 9 high, over 9 very high. */
export function shrinkSwellOf(lep: number | null): ShrinkSwell | null {
  if (lep === null || !Number.isFinite(lep)) return null;
  if (lep < 3) return "low";
  if (lep < 6) return "moderate";
  if (lep <= 9) return "high";
  return "very high";
}

/** "Bw, 17-36 in (43-91 cm)": inches for the reader, centimetres as NRCS publishes them. */
export function layerText(h: Horizon): string {
  const inch = (cm: number) => Math.round(cm / 2.54);
  return `${h.name ?? "layer"}, ${inch(h.top ?? 0)}-${inch(h.bottom ?? 0)} in (${h.top}-${h.bottom} cm)`;
}

export interface Pick {
  soilId: string;
  label: string;
  uscs: string;
  horizon: string; // "Bw, 43-91 cm"
  organic: boolean;
}

/** An O horizon is leaf litter and humus on top of the mineral soil. It is stripped before building, so it is not picked. */
export const isOrganicHorizon = (h: Horizon) => /^\d*O/.test(String(h.name ?? ""));
/**
 * The surface layer is topsoil: an A horizon starting at 0 cm, or any surface layer up to 30 cm thick (older surveys
 * name it H1). It is stripped before a wall is built and is never used as structural backfill.
 */
export const isSurfaceTopsoil = (h: Horizon) => h.top === 0 && (/^\d*A/.test(String(h.name ?? "")) || (h.bottom !== null && h.bottom <= 30));

function pickIn(horizons: Horizon[], window: [number, number], purpose: "backfill" | "foundation"): Pick | null {
  let best: { soil: SoilType; h: Horizon } | null = null;
  const worse = purpose === "backfill" ? worseBackfill : worseFoundation;
  for (const h of horizons.filter((x) => overlaps(x, window) && !isOrganicHorizon(x) && !isSurfaceTopsoil(x))) {
    const soil = soilForUscs(h.uscs, purpose);
    if (!soil) continue;
    // Keep the first (shallowest) horizon unless a deeper one is strictly worse.
    if (!best || (best.soil !== soil && worse(best.soil, soil) === soil)) best = { soil, h };
  }
  if (!best) return null;
  return {
    soilId: best.soil.id,
    label: best.soil.label,
    uscs: String(best.h.uscs),
    horizon: layerText(best.h),
    organic: groupsOf(best.h.uscs).some((g) => ORGANIC.has(g)),
  };
}

export interface WallSoil {
  foundation: Pick | null;
  backfill: Pick | null;
  shrinkSwell: ShrinkSwell | null;
  maxLep: number | null;
  /** True when organic material (an O horizon, or a PT, OL or OH class) reaches the depth a base sits at. */
  organicAtBase: boolean;
}

export function wallSoilFrom(horizons: Horizon[]): WallSoil {
  const lepIn = horizons.filter((h) => overlaps(h, BACKFILL_WINDOW_CM) && h.lep !== null).map((h) => h.lep as number);
  const maxLep = lepIn.length ? Math.max(...lepIn) : null;
  return {
    foundation: pickIn(horizons, FOUNDATION_WINDOW_CM, "foundation"),
    backfill: pickIn(horizons, BACKFILL_WINDOW_CM, "backfill"),
    shrinkSwell: shrinkSwellOf(maxLep),
    maxLep,
    organicAtBase: horizons.some((h) => overlaps(h, FOUNDATION_WINDOW_CM) && (isOrganicHorizon(h) || groupsOf(h.uscs).some((g) => ORGANIC.has(g)))),
  };
}
