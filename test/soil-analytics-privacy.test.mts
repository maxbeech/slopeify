// The place someone looks up on /soil (?q=...) is personal data. gtag fills page_location
// from the live URL on every event, so this checks that nothing the analytics module pushes,
// page views or custom events such as soil_lookup, carries the address. Analytics is switched
// on with a fake measurement id; nothing leaves the process.
process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-TEST000000";

const ADDRESS = "120 11th Ave NE, Sibley, IA 51249";
const SOIL_URL = `https://www.slopeify.com/soil?q=${encodeURIComponent(ADDRESS)}&utm_source=x`;
const g = globalThis as unknown as { window?: unknown; document?: unknown };
const win = { dataLayer: [] as unknown[], location: { href: SOIL_URL } };
g.window = win;
g.document = { title: "Soil report", referrer: `https://www.slopeify.com/soil?q=${encodeURIComponent("9 Elm St, Ames, IA")}` };

const analytics = await import("../lib/openhelm-analytics.tsx");
const { trackJourney } = await import("../lib/analytics-events.ts");

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.error(`  FAIL ${name} ${detail}`); }
}

const entries = () => win.dataLayer.map((args) => Array.from(args as ArrayLike<unknown>));
const sent = () => JSON.stringify(entries());
const leaks = (s: string) => /11th|Sibley|Elm St|Ames|q=/.test(s);

check("analytics is on for this suite", analytics.analyticsEnabled === true);

check("soil_lookup event recorded", trackJourney("soil_lookup", { status: "reported", state: "IA" }) === true);
const ev = entries().find((a) => a[0] === "event" && a[1] === "soil_lookup");
const params = (ev?.[2] ?? {}) as Record<string, string>;
check("the event carries a redacted page_location", params.page_location === "https://www.slopeify.com/soil?utm_source=x", params.page_location);
check("the event carries a redacted page_referrer", params.page_referrer === "https://www.slopeify.com/soil", params.page_referrer);
const setIdx = entries().findIndex((a) => a[0] === "set" && typeof a[1] === "object" && "page_location" in (a[1] as object));
const evIdx = entries().findIndex((a) => a[0] === "event" && a[1] === "soil_lookup");
check("a redacted page_location is set before the event, for gtag's own fill-in", setIdx >= 0 && setIdx < evIdx);

analytics.trackPageView(`/soil?q=${encodeURIComponent(ADDRESS)}`);
const pv = entries().find((a) => a[0] === "event" && a[1] === "page_view")?.[2] as Record<string, string> | undefined;
check("page_view path and location are redacted", pv?.page_path === "/soil" && pv?.page_location === "https://www.slopeify.com/soil?utm_source=x", JSON.stringify(pv));

check("no address, and no q=, anywhere in the dataLayer", !leaks(sent()), sent());

// The privacy page must keep describing what the site really runs.
const { readFileSync } = await import("node:fs");
const policy = readFileSync(new URL("../app/privacy/page.tsx", import.meta.url), "utf8");
check("privacy page names Google Analytics and Sentry", /Google Analytics/.test(policy) && /Sentry/.test(policy));
check("privacy page does not deny analytics or cookies", !/do not currently run page analytics|do not set advertising or tracking cookies/.test(policy));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
