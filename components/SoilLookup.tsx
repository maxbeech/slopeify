"use client";

// The address box on /soil. Calls GET /api/soil, keeps the query in the URL (?q=) so a result can be
// shared or bookmarked, and shows every outcome the API can give: a report, nothing mapped here, an
// address the Census cannot place, a fair-use limit, or an upstream outage with a retry.
import { useCallback, useEffect, useRef, useState } from "react";
import SoilReport from "./SoilReport";
import type { LookupResult } from "@/lib/soil-survey/lookup";
import { trackJourney } from "@/lib/analytics-events";

// Real places, chosen because each shows a different soil. Each one runs a live lookup.
const EXAMPLES = [
  { label: "Clay farmland, Iowa", q: "120 11th Ave NE, Sibley, IA 51249" },
  { label: "Sand, central Florida", q: "28.4500, -81.5000" },
  { label: "Expansive clay, Dallas", q: "32.9100, -96.6400" },
];

type State =
  | { kind: "idle" }
  | { kind: "loading"; q: string }
  | { kind: "done"; r: LookupResult }
  | { kind: "problem"; title: string; message: string; retry: boolean; q: string };

const TITLES: Record<string, string> = {
  not_located: "We could not find that address",
  no_map_unit: "No soil is mapped at this point",
  outside_us: "Outside the U.S. soil survey",
  bad_input: "Check the address",
  rate_limited: "Fair-use limit reached",
  upstream_unavailable: "The public soil service did not answer",
};

export default function SoilLookup() {
  const [q, setQ] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const resultRef = useRef<HTMLDivElement>(null);

  const run = useCallback(async (query: string) => {
    const clean = query.trim();
    if (!clean) {
      setState({ kind: "problem", title: TITLES.bad_input, message: "Type a street address with the town and state, or a latitude and longitude.", retry: false, q: clean });
      return;
    }
    setState({ kind: "loading", q: clean });
    window.history.replaceState(null, "", `${window.location.pathname}?q=${encodeURIComponent(clean)}`);
    try {
      const res = await fetch(`/api/soil?q=${encodeURIComponent(clean)}`, { headers: { Accept: "application/json" } });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body) {
        const code: string = body?.error?.code ?? "upstream_unavailable";
        setState({
          kind: "problem",
          title: TITLES[code] ?? "Something went wrong",
          message: body?.error?.message ?? "The lookup did not finish. Try again in a minute.",
          retry: code !== "bad_input",
          q: clean,
        });
        trackJourney("soil_lookup", { status: code, state: "" });
        return;
      }
      const r = body as LookupResult;
      trackJourney("soil_lookup", { status: r.status, state: r.location?.state ?? "" });
      if (r.soil) setState({ kind: "done", r });
      else setState({ kind: "problem", title: TITLES[r.status] ?? "No result", message: r.message, retry: false, q: clean });
    } catch {
      setState({ kind: "problem", title: "No connection", message: "Your browser could not reach Slopeify. Check the connection and try again.", retry: true, q: clean });
    }
  }, []);

  // A shared link (?q=...) runs its lookup once on arrival.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("q");
    if (fromUrl) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQ(fromUrl);
      run(fromUrl);
    }
  }, [run]);

  useEffect(() => {
    if (state.kind === "done") resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [state.kind]);

  const busy = state.kind === "loading";
  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          run(q);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <label htmlFor="soil-q" className="sr-only">
          Street address, or latitude and longitude
        </label>
        <input
          id="soil-q"
          name="q"
          type="text"
          inputMode="search"
          autoComplete="street-address"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={300}
          placeholder="Street address, town, state, or 35.5951, -82.5515"
          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-emerald-700 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-70"
        >
          {busy ? "Reading the survey…" : "Read my soil"}
        </button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <span className="text-slate-500">Try:</span>
        {EXAMPLES.map((ex) => (
          <button
            key={ex.q}
            type="button"
            disabled={busy}
            onClick={() => {
              setQ(ex.q);
              run(ex.q);
            }}
            className="text-emerald-800 underline decoration-emerald-300 underline-offset-4 hover:decoration-emerald-700 disabled:opacity-60"
          >
            {ex.label}
          </button>
        ))}
      </div>

      <div ref={resultRef} aria-live="polite" className="scroll-mt-20">
        {busy && (
          <div className="mt-8 space-y-3" aria-label="Loading">
            <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
            <div className="h-7 w-80 max-w-full animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-slate-100" />
            <p className="pt-2 text-sm text-slate-500">Finding the address and reading the USDA soil survey. This usually takes two to five seconds.</p>
          </div>
        )}
        {state.kind === "problem" && (
          <div className="mt-8 max-w-2xl border-l-4 border-amber-400 pl-4" role="alert">
            <h2 className="font-semibold text-slate-900">{state.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{state.message}</p>
            {state.retry && (
              <button type="button" onClick={() => run(state.q)} className="mt-3 text-sm font-semibold text-emerald-800 underline underline-offset-4">
                Try again
              </button>
            )}
          </div>
        )}
        {state.kind === "done" && <SoilReport r={state.r} />}
      </div>
    </div>
  );
}
