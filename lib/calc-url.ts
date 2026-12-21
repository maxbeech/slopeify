// Single source of truth for encoding/decoding the designer inputs to URL query
// params, so any result is shareable, bookmarkable and deep-linkable. Pure +
// validated: every value is clamped or checked against its allowed set, so a
// hand-edited or tracking-param-only URL can never produce NaN or a bad input.
import { DEFAULT_INPUTS, clampInputs, type DesignInputs } from "./design";
import { SOILS, FOUNDATION_SOILS } from "./soil";
import { WALL_TYPES } from "./wall";
import { STATES } from "./states";
import { BLOCK_SIZES } from "./materials";

const SOIL_IDS = SOILS.map((s) => s.id);
const FOUND_IDS = FOUNDATION_SOILS.map((s) => s.id);
const WALL_IDS = WALL_TYPES.map((w) => w.id);
const STATE_SLUGS = STATES.map((s) => s.slug);
const BLOCK_IDS = BLOCK_SIZES.map((b) => b.id);

function num(v: string | null, min: number, max: number, fallback: number): number {
  if (v === null || v.trim() === "") return fallback;
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
function pick<T extends string>(v: string | null, allowed: T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}
// Snap a numeric param to the nearest value the matching <select> offers, so a
// hand-edited / out-of-range URL never leaves a controlled select with no option.
const SLOPE_OPTIONS = [0, 14, 18, 26];
function snap(v: number, options: number[]): number {
  return options.reduce((best, o) => (Math.abs(o - v) < Math.abs(best - v) ? o : best), options[0]);
}
function bool(v: string | null, fallback: boolean): boolean {
  if (v === null) return fallback;
  return v === "1" || v === "true";
}

export function encodeInputs(raw: DesignInputs): string {
  // Clamp first, so a field mid-edit (empty → NaN) never emits a junk URL param.
  const i = clampInputs(raw);
  return new URLSearchParams({
    h: String(i.heightFt),
    l: String(i.lengthFt),
    b: i.backfillSoilId,
    f: i.foundationSoilId,
    w: i.wallTypeId,
    sl: String(i.slopeDeg),
    sc: String(i.surcharge),
    r: i.restrained ? "1" : "0",
    sat: i.saturated ? "1" : "0",
    st: i.stateSlug,
    bs: i.blockSizeId,
  }).toString();
}

export function decodeInputs(search: string, fallbackState = DEFAULT_INPUTS.stateSlug): DesignInputs {
  const p = new URLSearchParams(search);
  if ([...p.keys()].length === 0) return { ...DEFAULT_INPUTS, stateSlug: fallbackState };
  return {
    heightFt: num(p.get("h"), 1, 30, DEFAULT_INPUTS.heightFt),
    lengthFt: num(p.get("l"), 1, 2000, DEFAULT_INPUTS.lengthFt),
    backfillSoilId: pick(p.get("b"), SOIL_IDS, DEFAULT_INPUTS.backfillSoilId),
    foundationSoilId: pick(p.get("f"), FOUND_IDS, DEFAULT_INPUTS.foundationSoilId),
    wallTypeId: pick(p.get("w"), WALL_IDS, DEFAULT_INPUTS.wallTypeId),
    slopeDeg: snap(num(p.get("sl"), 0, 34, DEFAULT_INPUTS.slopeDeg), SLOPE_OPTIONS),
    surcharge: num(p.get("sc"), 0, 2000, DEFAULT_INPUTS.surcharge),
    restrained: bool(p.get("r"), DEFAULT_INPUTS.restrained),
    saturated: bool(p.get("sat"), DEFAULT_INPUTS.saturated),
    stateSlug: pick(p.get("st"), STATE_SLUGS, fallbackState),
    blockSizeId: pick(p.get("bs"), BLOCK_IDS, DEFAULT_INPUTS.blockSizeId),
  };
}

// Where the soils came from, when the /soil lookup set them: mu = NRCS map unit key, sq = the query typed.
// Kept apart from DesignInputs so the engine, the Pro report and share links stay unchanged.
/**
 * Where the calculator's soils came from. Only the NRCS map unit key goes in the URL,
 * so a shared link or an analytics page view never carries the address someone typed.
 * The address itself stays in this tab's sessionStorage (rememberSoilQuery), keyed by map unit.
 */
export interface SoilSource {
  mukey: string;
  query: string | null;
}

export const SOIL_QUERY_KEY = (mukey: string) => `slopeify:soil-query:${mukey}`;

export function cleanSoilQuery(raw: string | null | undefined): string | null {
  const q = String(raw ?? "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
  return q.length >= 3 ? q : null;
}

type Store = Pick<Storage, "getItem" | "setItem">;
const tabStore = (): Store | null => {
  try { return typeof window === "undefined" ? null : window.sessionStorage; } catch { return null; }
};

/** Called by the soil report just before it opens the calculator. */
export function rememberSoilQuery(mukey: string, query: string, store: Store | null = tabStore()): void {
  const q = cleanSoilQuery(query);
  if (!store || !q || !/^\d{1,12}$/.test(mukey)) return;
  try { store.setItem(SOIL_QUERY_KEY(mukey), q); } catch { /* storage full or blocked: the line just omits the address */ }
}

export function decodeSoilSource(search: string, store: Store | null = tabStore()): SoilSource | null {
  const mukey = new URLSearchParams(search).get("mu") ?? "";
  if (!/^\d{1,12}$/.test(mukey)) return null;
  let query: string | null = null;
  try { query = cleanSoilQuery(store?.getItem(SOIL_QUERY_KEY(mukey))); } catch { query = null; }
  return { mukey, query };
}

/** The "&mu=.." suffix for a URL that already has a query string, or "" when there is no source. */
export function encodeSoilSource(src: SoilSource | null): string {
  return src ? `&${new URLSearchParams({ mu: src.mukey }).toString()}` : "";
}
