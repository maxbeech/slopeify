"use client";


// Renders one soil lookup result. Pure: every value shown comes from the API response,
// and a value NRCS leaves blank is shown as "Not reported", never as zero.
import Link from "next/link";
import type { LookupResult } from "@/lib/soil-survey/lookup";
import { soilById, type SoilType } from "@/lib/soil";
import { cmToIn } from "@/lib/soil-survey/interpret";
import { trackJourney } from "@/lib/analytics-events";
import { rememberSoilQuery } from "@/lib/calc-url";

const NR = "Not reported";
const depth = (cm: number | null) => (cm === null ? NR : `${cmToIn(cm)} in (${cm} cm)`);
const longDate = (iso: string | null) => {
  if (!iso) return NR;
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`;
};

// NRCS's own meaning of each limitation class, in plain words.
const RATING_MEANING: Record<string, string> = {
  "Not limited": "The soil suits this use. Expect good performance and low upkeep.",
  "Somewhat limited": "One or more soil features work against this use, but planning, design or installation can usually overcome them.",
  "Very limited": "One or more soil features work against this use and cannot be overcome without major soil work, special design or expensive installation.",
};
const tone = (r: string | null) =>
  r === "Very limited" ? "bg-rose-50 text-rose-800 ring-rose-200" : r === "Somewhat limited" ? "bg-amber-50 text-amber-800 ring-amber-200" : r === "Not limited" ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-100 text-slate-600 ring-slate-200";

function Pill({ rating }: { rating: string | null }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tone(rating)}`}>{rating ?? "Not rated"}</span>;
}

function Fact({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="py-2.5 sm:grid sm:grid-cols-[200px_1fr] sm:gap-4">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900">
        {value}
        {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
      </dd>
    </div>
  );
}

function SoilClass({ title, pick, soil, efpLabel }: { title: string; pick: { uscs: string; horizon: string } | null; soil: SoilType | null; efpLabel: string }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</div>
      {pick && soil ? (
        <>
          <div className="mt-1 text-lg font-semibold text-slate-900">{soil.label}</div>
          <div className="text-sm text-slate-600">
            USCS {pick.uscs} in the {pick.horizon} layer
          </div>
          <div className="tabular mt-2 text-sm text-slate-700">
            {efpLabel === "bearing" ? `${soil.bearing.toLocaleString()} psf presumptive bearing (IBC 1806.2)` : `${soil.efpActive} psf/ft active lateral load (IBC 1610.1)`}
          </div>
        </>
      ) : (
        <div className="mt-1 text-sm text-slate-600">NRCS gives no USCS class at this depth.</div>
      )}
    </div>
  );
}

export default function SoilReport({ r }: { r: LookupResult }) {
  const s = r.soil;
  if (!s) return null;
  const f = s.wall.foundation ? soilById(s.wall.foundation.soilId) : null;
  const b = s.wall.backfill ? soilById(s.wall.backfill.soilId) : null;
  const septic = s.septic;
  const other = s.uses.filter((u) => u.key !== "septic");

  return (
    <article className="mt-8" aria-label="Soil report">
      <header className="border-b border-slate-200 pb-6">
        <div className="text-sm text-slate-500">{r.location?.matched ?? r.query}</div>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{s.mapUnit.name ?? "Unnamed map unit"}</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-slate-700">{r.message}</p>
        <p className="mt-3 text-xs text-slate-500">
          USDA soil survey: {s.mapUnit.areaName ?? NR}, data dated {longDate(s.mapUnit.surveyDate)}. Map unit {s.mapUnit.symbol ?? NR} (key {s.mapUnit.mukey}). Read on {longDate(r.retrievedOn)}.
          {r.location?.via && r.location.via !== "as entered" ? ` Address matched ${r.location.via}.` : ""}
        </p>
      </header>

      {/* 1. The wall: the reason this page exists on Slopeify */}
      <section className="border-b border-slate-200 py-8">
        <h3 className="text-lg font-bold text-slate-900">For a retaining wall</h3>
        {s.wall.foundation || s.wall.backfill ? (
          <>
            <div className="mt-5 grid gap-8 sm:grid-cols-2">
              <SoilClass title="Under the base (1 to 3 ft down)" pick={s.wall.foundation} soil={f} efpLabel="bearing" />
              <SoilClass title="Behind the wall, if you reuse this soil" pick={s.wall.backfill} soil={b} efpLabel="lateral" />
            </div>
            {b && !b.suitableBackfill && (
              <p className="mt-5 max-w-3xl text-sm text-slate-700">
                This soil makes poor backfill. Clean gravel behind the wall pushes {b.efpActive - 30} psf/ft less than this soil does (30 against {b.efpActive} psf/ft), and it drains.
              </p>
            )}
            {r.calculator && (
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href={r.calculator.url}
                  onClick={() => {
                    if (r.soil) rememberSoilQuery(r.soil.mapUnit.mukey, r.query);
                    trackJourney("soil_to_calculator", { foundation: r.calculator!.foundationSoilId, backfill: r.calculator!.backfillSoilId });
                  }}
                  className="inline-flex justify-center rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
                >
                  Use these soils in the wall calculator
                </Link>
                <span className="text-xs text-slate-500">Sets the foundation and backfill soil{r.location?.state ? " and the state" : ""}. You can change them there.</span>
              </div>
            )}
          </>
        ) : (
          <p className="mt-3 max-w-3xl text-sm text-slate-700">
            NRCS gives no Unified (USCS) class for this map unit, so we cannot choose a soil for the calculator. That is normal for urban land, where the ground has been cut, filled or paved. A site visit, or a test pit, is the way to find out what is there.
          </p>
        )}
        {s.notes.length > 0 && (
          <ul className="mt-6 max-w-3xl space-y-2 text-sm text-slate-700">
            {s.notes.map((n) => (
              <li key={n} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden />
                {n}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 2. Septic */}
      <section className="border-b border-slate-200 py-8">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-lg font-bold text-slate-900">For a septic drain field</h3>
          <Pill rating={septic.rating} />
        </div>
        {septic.rating && <p className="mt-2 max-w-3xl text-sm text-slate-700">{RATING_MEANING[septic.rating]}</p>}
        {septic.reasons.length > 0 && (
          <p className="mt-2 max-w-3xl text-sm text-slate-700">
            NRCS gives these reasons, strongest first: <strong>{septic.reasons.map((x) => x.text.toLowerCase()).join(", ")}</strong>.
          </p>
        )}
        <dl className="mt-4 max-w-3xl divide-y divide-slate-100">
          <Fact
            label="Slowest layer in the top 5 ft"
            value={septic.slowestKsatInHr === null ? NR : `${septic.slowestKsatInHr} in/hr (${septic.slowestKsat} µm/s), ${septic.slowestLayer}`}
            hint="Saturated hydraulic conductivity from NRCS. It is not a perc rate: your health department still needs a perc test or soil evaluation on site."
          />
          <Fact label="Water table, shallowest" value={depth(s.props.waterTableCm)} />
          <Fact label="Bedrock, shallowest" value={depth(s.props.bedrockCm)} />
          <Fact label="Flooding" value={s.props.flooding ?? NR} />
          <Fact label="Drainage class" value={s.props.drainage ?? NR} />
          <Fact label="Hydrologic soil group" value={s.props.hydgrp ?? NR} hint="A drains fastest, D slowest (NRCS National Engineering Handbook, Part 630, Chapter 7)." />
        </dl>
      </section>

      {/* 3. Building ratings */}
      <section className="border-b border-slate-200 py-8">
        <h3 className="text-lg font-bold text-slate-900">Other NRCS ratings</h3>
        <ul className="mt-4 max-w-3xl divide-y divide-slate-100">
          {other.map((u) => (
            <li key={u.key} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm text-slate-800">{u.label}</span>
              <span className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                {u.reasons.length > 0 && <span>{u.reasons.map((x) => x.text).join(", ")}</span>}
                <Pill rating={u.rating} />
              </span>
            </li>
          ))}
        </ul>
        {s.component && (
          <dl className="mt-4 max-w-3xl divide-y divide-slate-100">
            <Fact label="Main soil" value={`${s.component.name ?? NR}${s.component.pct !== null ? `, ${s.component.pct}% of the map unit` : ""}`} hint={s.otherComponents.length ? `Also in the map unit: ${s.otherComponents.map((c) => `${c.name ?? "unnamed"}${c.pct !== null ? ` ${c.pct}%` : ""}`).join(", ")}.` : undefined} />
            <Fact label="Frost action" value={s.component.frostAction ?? NR} />
            <Fact label="Corrosion of concrete" value={s.component.corrosionConcrete ?? NR} />
            <Fact label="Corrosion of steel" value={s.component.corrosionSteel ?? NR} />
            <Fact label="Slope (map unit)" value={s.props.slopePct === null ? NR : `${s.props.slopePct}%`} />
          </dl>
        )}
      </section>

      {/* 4. Layers */}
      {s.horizons.length > 0 && (
        <section className="border-b border-slate-200 py-8">
          <h3 className="text-lg font-bold text-slate-900">Soil layers, {s.component?.name ?? "main soil"}</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-3 font-medium">Depth</th>
                  <th className="py-2 pr-3 font-medium">Layer</th>
                  <th className="py-2 pr-3 font-medium">Texture</th>
                  <th className="py-2 pr-3 font-medium">USCS</th>
                  <th className="py-2 pr-3 text-right font-medium">Ksat in/hr</th>
                  <th className="py-2 text-right font-medium">Shrink-swell %</th>
                </tr>
              </thead>
              <tbody className="tabular">
                {s.horizons.map((h, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="py-2 pr-3 text-slate-700">
                      {h.top === null || h.bottom === null ? NR : `${cmToIn(h.top)}-${cmToIn(h.bottom)} in`}
                    </td>
                    <td className="py-2 pr-3 text-slate-700">{h.name ?? ""}</td>
                    <td className="py-2 pr-3 text-slate-700">{h.texture ?? NR}</td>
                    <td className="py-2 pr-3 text-slate-700">{h.uscs ?? NR}</td>
                    <td className="py-2 pr-3 text-right text-slate-700">{h.ksat === null ? NR : (Math.round(h.ksat * 0.141732 * 100) / 100).toString()}</td>
                    <td className="py-2 text-right text-slate-700">{h.lep === null ? NR : h.lep}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">Representative values for the main soil. The topsoil and any leaf litter are left out when we pick the wall soils, because they are stripped before building.</p>
        </section>
      )}

      <footer className="py-6 text-xs leading-relaxed text-slate-500">
        <p>{r.note}</p>
        <p className="mt-2">
          Sources:{" "}
          {r.sources.map((src, i) => (
            <span key={src.url}>
              {i > 0 && ", "}
              <a href={src.url} className="underline hover:text-slate-700" rel="noopener" target="_blank">
                {src.name}
              </a>
            </span>
          ))}
          .
        </p>
        {s.boundary.length > 0 && <p className="mt-2">This point sits on a map unit boundary. The neighbouring unit is {s.boundary.map((x) => x.name).join(", ")}.</p>}
      </footer>
    </article>
  );
}
