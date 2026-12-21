// Turn the NRCS rows for one point into a plain report object.
// Blank stays blank: a null depth is "not reported", never 0 and never "none".
// Ported from soilnote (src/soil.js); horizons, the septic reading and the wall notes are new.
import { RATINGS, SEPTIC_WINDOW_CM, USES, type Rating, type UseKey } from "./defs";
import type { Row } from "./sda";
import { layerText, overlaps, wallSoilFrom, type Horizon, type WallSoil } from "./wall-soil";

const num = (v: unknown): number | null => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
const text = (v: unknown): string | null => {
  const s = String(v ?? "").trim();
  return s ? s : null;
};

/** SDA gives the survey area's data date as M/D/YYYY with a time. Anything that does not read as a real date stays null. */
export function surveyIso(v: unknown): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(String(v ?? ""));
  if (!m) return null;
  const y = Number(m[3]);
  const mo = Number(m[1]);
  const d = Number(m[2]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
}

export const ratingOf = (v: unknown): Rating | null => (RATINGS.includes(v as Rating) ? (v as Rating) : null);
export const cmToIn = (cm: number) => Math.round(cm / 2.54);
/** 1 micrometre per second = 3.6 mm per hour = 0.1417 inches per hour. */
export const ksatInPerHr = (umS: number) => Math.round(umS * 0.141732 * 100) / 100;

export interface Component {
  cokey: string;
  name: string | null;
  pct: number | null;
  major: boolean;
  drainage: string | null;
  hydgrp: string | null;
  taxonomy: string | null;
  frostAction: string | null;
  corrosionConcrete: string | null;
  corrosionSteel: string | null;
  rows: Row[];
}

export function groupComponents(rows: Row[]): Component[] {
  const by = new Map<string, Component>();
  for (const r of rows) {
    const k = String(r.cokey);
    if (!by.has(k))
      by.set(k, {
        cokey: k,
        name: text(r.compname),
        pct: num(r.comppct_r),
        major: String(r.majcompflag ?? "").trim() === "Yes",
        drainage: text(r.drainagecl),
        hydgrp: text(r.hydgrp),
        taxonomy: text(r.taxclname),
        frostAction: text(r.frostact),
        corrosionConcrete: text(r.corcon),
        corrosionSteel: text(r.corsteel),
        rows: [],
      });
    if (r.mrulename) by.get(k)!.rows.push(r);
  }
  return [...by.values()].sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1));
}

export interface Reason {
  text: string;
  index: number;
  component: string | null;
}

/** The reasons NRCS gives for a rating, highest-weight first, from the first major component that has any. */
export function reasonsFor(comps: Component[], rule: string, max = 3): Reason[] {
  for (const c of comps) {
    const rows = c.rows.filter((r) => r.mrulename === rule && Number(r.ruledepth) === 1 && num(r.interphr) !== null && Number(r.interphr) > 0);
    if (rows.length)
      return rows
        .sort((a, b) => Number(b.interphr) - Number(a.interphr))
        .slice(0, max)
        .map((r) => ({ text: String(r.interphrc), index: Number(r.interphr), component: c.name }));
  }
  return [];
}

/** Group horizon rows (one per USCS alternative) into one horizon each, for one component. */
export function horizonsFor(rows: Row[], cokey: string): Horizon[] {
  const by = new Map<string, { h: Horizon; rv: boolean }>();
  for (const r of rows.filter((x) => String(x.cokey) === cokey)) {
    const k = String(r.chkey);
    const uscs = text(r.unifiedcl);
    const rv = String(r.urv ?? "").trim() === "Yes";
    const cur = by.get(k);
    if (!cur) {
      by.set(k, {
        rv,
        h: { name: text(r.hzname), top: num(r.hzdept_r), bottom: num(r.hzdepb_r), uscs, texture: text(r.texdesc), ksat: num(r.ksat_r), lep: num(r.lep_r) },
      });
    } else if (rv && !cur.rv && uscs) {
      // The representative USCS class wins over an alternative listed first.
      cur.h.uscs = uscs;
      cur.rv = true;
    }
  }
  return [...by.values()].map((x) => x.h).sort((a, b) => (a.top ?? 0) - (b.top ?? 0));
}

export interface UseRating {
  key: UseKey;
  label: string;
  rating: Rating | null;
  reasons: Reason[];
}

export interface SoilReading {
  mapUnit: { mukey: string; symbol: string | null; name: string | null; farmland: string | null; areaSymbol: string | null; areaName: string | null; surveyDate: string | null };
  props: {
    drainage: string | null;
    hydgrp: string | null;
    slopePct: number | null;
    waterTableCm: number | null;
    bedrockCm: number | null;
    flooding: string | null;
    pondingPct: number | null;
    hydricPct: number | null;
  };
  component: Omit<Component, "rows"> | null;
  otherComponents: { name: string | null; pct: number | null }[];
  horizons: Horizon[];
  uses: UseRating[];
  septic: { rating: Rating | null; reasons: Reason[]; slowestKsat: number | null; slowestKsatInHr: number | null; slowestLayer: string | null };
  wall: WallSoil;
  notes: string[];
  boundary: { symbol: string | null; name: string | null }[];
  status: "reported" | "partial" | "unrated";
}

export function interpret(unit: Row, compRows: Row[], horizonRows: Row[], others: Row[] = []): SoilReading {
  const comps = groupComponents(compRows);
  const dominant = comps.find((c) => c.major) ?? comps[0] ?? null;
  const horizons = dominant ? horizonsFor(horizonRows, dominant.cokey) : [];
  const uses: UseRating[] = USES.map((u) => {
    const rating = ratingOf(unit[u.col]);
    return { key: u.key, label: u.label, rating, reasons: rating && rating !== "Not limited" ? reasonsFor(comps, u.rule) : [] };
  });
  const rated = uses.filter((u) => u.rating).length;

  const septicLayers = horizons.filter((h) => overlaps(h, SEPTIC_WINDOW_CM) && h.ksat !== null);
  const slow = septicLayers.length ? septicLayers.reduce((a, b) => ((b.ksat as number) < (a.ksat as number) ? b : a)) : null;
  const septicUse = uses.find((u) => u.key === "septic")!;

  const props = {
    drainage: text(unit.drclassdcd),
    hydgrp: text(unit.hydgrpdcd),
    slopePct: num(unit.slopegraddcp),
    waterTableCm: num(unit.wtdepannmin),
    bedrockCm: num(unit.brockdepmin),
    flooding: text(unit.flodfreqdcd),
    pondingPct: num(unit.pondfreqprs),
    hydricPct: num(unit.hydclprs),
  };
  const wall = wallSoilFrom(horizons);

  return {
    mapUnit: {
      mukey: String(unit.mukey),
      symbol: text(unit.musym),
      name: text(unit.muname),
      farmland: text(unit.farmlndcl),
      areaSymbol: text(unit.areasymbol),
      areaName: text(unit.areaname),
      surveyDate: surveyIso(unit.saverest),
    },
    props,
    component: dominant
      ? {
          cokey: dominant.cokey,
          name: dominant.name,
          pct: dominant.pct,
          major: dominant.major,
          drainage: dominant.drainage,
          hydgrp: dominant.hydgrp,
          taxonomy: dominant.taxonomy,
          frostAction: dominant.frostAction,
          corrosionConcrete: dominant.corrosionConcrete,
          corrosionSteel: dominant.corrosionSteel,
        }
      : null,
    otherComponents: comps.filter((c) => c !== dominant).map((c) => ({ name: c.name, pct: c.pct })),
    horizons,
    uses,
    septic: {
      rating: septicUse.rating,
      reasons: septicUse.reasons,
      slowestKsat: slow ? slow.ksat : null,
      slowestKsatInHr: slow && slow.ksat !== null ? ksatInPerHr(slow.ksat) : null,
      slowestLayer: slow ? layerText(slow) : null,
    },
    wall,
    notes: notesFor(props, wall, dominant),
    boundary: others.map((o) => ({ symbol: text(o.musym), name: text(o.muname) })),
    status: rated === uses.length ? "reported" : rated === 0 ? "unrated" : "partial",
  };
}

/** Plain warnings for a wall builder, each from a published NRCS value. Nothing here is guessed. */
export function notesFor(props: SoilReading["props"], wall: WallSoil, c: Component | null): string[] {
  const out: string[] = [];
  if (wall.shrinkSwell === "high" || wall.shrinkSwell === "very high")
    out.push(`Shrink-swell is ${wall.shrinkSwell} (linear extensibility ${wall.maxLep}%). Do not use this soil as backfill; bring in clean gravel or crushed stone.`);
  if (wall.organicAtBase || wall.backfill?.organic || wall.foundation?.organic)
    out.push("NRCS lists organic material at the depth a wall base sits. Organic soil compresses and is not a bearing soil, so the base needs an engineer.");
  if (props.bedrockCm !== null && props.bedrockCm <= 150)
    out.push(
      props.bedrockCm === 0
        ? "Part of this map unit has bedrock at the surface. Expect rock in the base trench, and very little depth for a septic field."
        : `Bedrock can be as shallow as ${cmToIn(props.bedrockCm)} in (${props.bedrockCm} cm). Expect rock in the base trench, and a shallow limit for a septic field.`,
    );
  if (props.waterTableCm !== null && props.waterTableCm <= 100)
    out.push(`The water table can rise to ${cmToIn(props.waterTableCm)} in (${props.waterTableCm} cm) below the surface. Drainage behind the wall is essential.`);
  if (props.flooding && !/^none$/i.test(props.flooding)) out.push(`NRCS rates flooding as ${props.flooding.toLowerCase()} for this map unit.`);
  if (c?.frostAction && /high/i.test(c.frostAction)) out.push(`Frost action is ${c.frostAction.toLowerCase()}. Keep the base below the frost line and the backfill free-draining.`);
  if (c?.corrosionConcrete && /high/i.test(c.corrosionConcrete)) out.push("Corrosion risk to concrete is high. Ask your supplier about sulfate-resistant concrete for a poured wall.");
  return out;
}
