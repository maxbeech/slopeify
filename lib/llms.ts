import { SITE } from "@/lib/site";
import { CALCULATORS } from "@/lib/calculators";
import { POSTS } from "@/lib/posts";
import { STATES } from "@/lib/states";
import { VISITOR_LIMIT, VISITOR_WINDOW_MS } from "@/lib/soil-survey/defs";

// Generated from the same data the pages render, so llms.txt cannot drift from the site.
// Spec: https://llmstxt.org
export function buildLlmsTxt(): string {
  const link = (path: string) => `${SITE.url}${path}`;
  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    `${SITE.name} is a free, browser-based retaining wall design tool. It computes lateral earth pressure (Rankine), minimum base width, overturning, sliding and bearing factors of safety, geogrid need, a materials takeoff with cost, and whether a permit is likely. It has no sign-up. Its soil report reads the USDA NRCS soil survey (SSURGO) for a U.S. address and passes the soil class into the calculator; the same lookup is a free public JSON API (no key, fair use ${VISITOR_LIMIT} requests per ${VISITOR_WINDOW_MS / 60000} minutes). Results are simplified planning estimates, not stamped engineering: walls over 4 ft or with a surcharge need an engineered design and a local permit.`,
    "",
    "## Core pages",
    "",
    `- [Wall designer](${link("/")}): design a wall and get factors of safety, geogrid check, takeoff and permit verdict`,
    `- [Calculators](${link("/calculators")}): cost, block count, base width and material-specific variants`,
    `- [Soil report](${link("/soil")}): USDA soil survey for an address in plain English: USCS class, drainage, depth to rock and water, septic rating with reasons, and the soil the wall calculator should use`,
    `- [Permits by state](${link("/states")}): frost depth, code reference and cost index for each state`,
    `- [Guides](${link("/blog")}): long-form retaining wall cost, permit and construction guides`,
    `- [Methodology](${link("/methodology")}): the code tables and formulas behind every number`,
    `- [Pricing](${link("/pricing")}): free calculator; one-time paid Pro design report`,
    `- [Find a pro](${link("/find-a-pro")}): find a retaining wall contractor or engineer near you`,
    "",
    "## API",
    "",
    `- [Soil lookup API (OpenAPI 3.1)](${link("/api/soil/openapi.json")}): GET ${link("/api/soil")}?q=<address or "lat, lon">, or ?lat=&lon=. Free, no key, ${VISITOR_LIMIT} requests per ${VISITOR_WINDOW_MS / 60000} minutes per client, ?sandbox=1 for a recorded real response. JSON with status, NRCS map unit, survey date, ratings with reasons, soil layers, wall soil classes, sources and the date read.`,
    "",
    "## Calculators",
    "",
    ...CALCULATORS.map((c) => `- [${c.title}](${link(`/calculators/${c.slug}`)}): ${c.description}`),
    "",
    "## Guides",
    "",
    ...POSTS.map((p) => `- [${p.title}](${link(`/blog/${p.slug}`)}): ${p.description}`),
    "",
    "## States",
    "",
    ...STATES.map((s) => `- [${s.name}](${link(`/states/${s.slug}`)}): frost depth ${s.frost} in, code ${s.code}`),
    "",
    "## Optional",
    "",
    `- [Sitemap](${link("/sitemap.xml")})`,
    `- [Privacy](${link("/privacy")})`,
    `- [Terms](${link("/terms")})`,
    `- Contact: ${SITE.contactEmail}`,
    "",
  ];
  return lines.join("\n");
}
