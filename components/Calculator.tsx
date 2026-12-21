"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { DEFAULT_INPUTS, designWall, type DesignInputs } from "@/lib/design";
import { decodeInputs, encodeInputs, decodeSoilSource, encodeSoilSource, type SoilSource } from "@/lib/calc-url";
import { SOILS, FOUNDATION_SOILS } from "@/lib/soil";
import { WALL_TYPES } from "@/lib/wall";
import { STATES } from "@/lib/states";
import { BLOCK_SIZES } from "@/lib/materials";
import { SURCHARGE_PRESETS } from "@/lib/earth-pressure";
import type { Focus } from "@/lib/calculators";
import CalcResults from "./CalcResults";
import { trackJourney } from "@/lib/analytics-events";
import { PRO_REPORT_PRICE_USD } from "@/lib/analytics-journey";

const SLOPES = [
  { deg: 0, label: "Level" },
  { deg: 14, label: "Gentle (4:1)" },
  { deg: 18, label: "Moderate (3:1)" },
  { deg: 26, label: "Steep (2:1)" },
];

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

const selCls =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30";

// Keep a numeric field usable while it is being edited: an empty field shows
// empty (not a jammed 0), and the engine clamps any transient NaN on its own.
const numVal = (n: number) => (Number.isFinite(n) ? n : "");

export default function Calculator({
  initial,
  focus = "design",
  lockWallType = false,
}: {
  initial?: Partial<DesignInputs>;
  focus?: Focus;
  lockWallType?: boolean;
}) {
  const [inputs, setInputs] = useState<DesignInputs>({ ...DEFAULT_INPUTS, ...initial });
  const [copied, setCopied] = useState(false);
  // Set when the soils came from the /soil lookup; cleared as soon as the visitor picks a soil by hand.
  const [soilSrc, setSoilSrc] = useState<SoilSource | null>(null);
  const usedReported = useRef(false);

  // Hydrate from a shared URL once on mount, then keep the URL in sync.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const fromUrl = decodeInputs(window.location.search, inputs.stateSlug);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (window.location.search) setInputs({ ...fromUrl, ...(lockWallType && initial?.wallTypeId ? { wallTypeId: initial.wallTypeId } : {}) });
    setSoilSrc(decodeSoilSource(window.location.search));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced: a slider drag or fast typing sets `inputs` many times a
  // second, and firing replaceState on every one of them hit Safari's "more
  // than 100 times per 10 seconds" throttle (SLOPEIFY_WEB-1). The URL only
  // needs to catch up with the latest inputs, not every intermediate value.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const id = window.setTimeout(() => {
      window.history.replaceState(null, "", `${window.location.pathname}?${encodeInputs(inputs)}${encodeSoilSource(soilSrc)}`);
    }, 300);
    return () => window.clearTimeout(id);
  }, [inputs, soilSrc]);

  const result = useMemo(() => designWall(inputs), [inputs]);
  // The free-user step: the first time a visitor changes an input (not the initial render
  // or a shared link loading), once per page view.
  const reportUse = () => {
    if (usedReported.current) return;
    usedReported.current = true;
    trackJourney("calculator_used", { wall_type: inputs.wallTypeId, state: inputs.stateSlug });
  };
  const set = <K extends keyof DesignInputs>(k: K, v: DesignInputs[K]) => { reportUse(); setInputs((p) => ({ ...p, [k]: v })); };
  const setNum = (k: "heightFt" | "lengthFt" | "surcharge", raw: string) =>
    set(k, (raw === "" ? Number.NaN : Number(raw)) as DesignInputs[typeof k]);

  async function share() {
    try {
      await navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
      <form className="space-y-4 self-start rounded-2xl border border-slate-200 bg-white p-5 shadow-sm print:hidden lg:sticky lg:top-20" onSubmit={(e) => e.preventDefault()}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Wall height" hint="Retained, ft">
            <input type="number" min={1} max={30} step={0.5} value={numVal(inputs.heightFt)} aria-label="Wall height in feet"
              onChange={(e) => setNum("heightFt", e.target.value)} className={selCls} />
          </Field>
          <Field label="Wall length" hint="ft">
            <input type="number" min={1} max={2000} step={1} value={numVal(inputs.lengthFt)} aria-label="Wall length in feet"
              onChange={(e) => setNum("lengthFt", e.target.value)} className={selCls} />
          </Field>
        </div>

        {!lockWallType && (
          <Field label="Wall type">
            <select value={inputs.wallTypeId} onChange={(e) => set("wallTypeId", e.target.value)} className={selCls} aria-label="Wall type">
              {WALL_TYPES.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
            </select>
          </Field>
        )}

        {inputs.wallTypeId === "segmental" && (
          <Field label="Block size" hint="Used for the block count">
            <select value={inputs.blockSizeId} onChange={(e) => set("blockSizeId", e.target.value)} className={selCls} aria-label="Block size">
              {BLOCK_SIZES.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
          </Field>
        )}

        <Field label="Backfill soil (behind the wall)">
          <select value={inputs.backfillSoilId} onChange={(e) => { setSoilSrc(null); set("backfillSoilId", e.target.value); }} className={selCls} aria-label="Backfill soil">
            {SOILS.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.uscs})</option>)}
          </select>
        </Field>

        <Field label="Foundation soil (under the base)">
          <select value={inputs.foundationSoilId} onChange={(e) => { setSoilSrc(null); set("foundationSoilId", e.target.value); }} className={selCls} aria-label="Foundation soil">
            {FOUNDATION_SOILS.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.bearing.toLocaleString()} psf)</option>)}
          </select>
        </Field>
        {soilSrc ? (
          <p className="-mt-2 text-xs leading-relaxed text-slate-600" data-testid="soil-source">
            {soilSrc.query ? (
              <>
                Soils set from the USDA soil survey for <span className="font-medium text-slate-800">{soilSrc.query}</span> (map unit {soilSrc.mukey}).{" "}
                <Link href={`/soil?q=${encodeURIComponent(soilSrc.query)}`} className="text-emerald-700 underline underline-offset-2">See the soil report</Link>
              </>
            ) : (
              <>
                Soils set from USDA soil survey map unit {soilSrc.mukey}.{" "}
                <Link href="/soil" className="text-emerald-700 underline underline-offset-2">Check your own address</Link>
              </>
            )}
          </p>
        ) : (
          <p className="-mt-2 text-xs text-slate-500">
            Not sure what soil you have? <Link href="/soil" className="text-emerald-700 underline underline-offset-2">Look it up by address</Link>
          </p>
        )}

        <Field label="Backfill slope">
          <select value={inputs.slopeDeg} onChange={(e) => set("slopeDeg", Number(e.target.value))} className={selCls} aria-label="Backfill slope">
            {SLOPES.map((s) => <option key={s.deg} value={s.deg}>{s.label}</option>)}
          </select>
        </Field>

        <Field label="Surcharge behind wall" hint="Load on the soil, psf">
          <input type="number" min={0} max={2000} step={10} value={numVal(inputs.surcharge)} aria-label="Surcharge load in psf"
            onChange={(e) => setNum("surcharge", e.target.value)} className={selCls} />
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {SURCHARGE_PRESETS.map((s) => (
              <button key={s.id} type="button" onClick={() => set("surcharge", s.psf)}
                className={`rounded-full border px-2.5 py-0.5 text-xs transition ${inputs.surcharge === s.psf ? "border-emerald-500 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600 hover:border-emerald-300"}`}>
                {s.label} {s.psf > 0 ? `(${s.psf})` : ""}
              </button>
            ))}
          </div>
        </Field>

        <Field label="State (for cost, permit and frost depth)">
          <select value={inputs.stateSlug} onChange={(e) => set("stateSlug", e.target.value)} className={selCls} aria-label="State">
            {STATES.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select>
        </Field>

        <div className="space-y-2 rounded-lg bg-slate-50 p-3 text-sm">
          <label className="flex items-center gap-2 text-slate-700">
            <input type="checkbox" checked={inputs.restrained} onChange={(e) => set("restrained", e.target.checked)} className="accent-emerald-700" />
            Wall is restrained at the top (use at-rest pressure)
          </label>
          <label className="flex items-center gap-2 text-slate-700">
            <input type="checkbox" checked={inputs.saturated} onChange={(e) => set("saturated", e.target.checked)} className="accent-emerald-700" />
            No working drainage (add hydrostatic, not recommended)
          </label>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={() => window.print()}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
            Print / Save PDF
          </button>
          <button type="button" onClick={share}
            className="flex-1 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-800">
            {copied ? "Link copied" : "Copy share link"}
          </button>
        </div>

        {/* The Pro report is built from this exact wall, so the link carries the inputs. */}
        <Link href={`/pricing?${encodeInputs(inputs)}`}
          className="block rounded-lg border border-emerald-700 px-3 py-2 text-center text-sm font-medium text-emerald-800 transition hover:bg-emerald-50">
          Get the Pro design report for this wall (${PRO_REPORT_PRICE_USD})
        </Link>
      </form>

      <div>
        <CalcResults r={result} focus={focus} />
      </div>
    </div>
  );
}
