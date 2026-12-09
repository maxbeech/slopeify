// Regression checks for the 2026-12-09 content lifecycle pass: the block-count
// guide is consolidated into the blocks calculator behind a 301, the calculator
// carries the method, and the how-to-build guide drops the unattributed quote
// and the dead NCMA link.
import { readFileSync } from "node:fs";
import { POSTS, postBySlug } from "../lib/posts.ts";
import { CALCULATORS, calcBySlug } from "../lib/calculators.ts";
import { CONTENT_REDIRECTS } from "../lib/content-redirects.ts";

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.error(`  FAIL ${name} ${detail}`); }
}

const root = new URL("..", import.meta.url);
const read = (rel: string) => readFileSync(new URL(rel, root), "utf8");

console.log("block-count consolidation");
const retired = "how-many-retaining-wall-blocks";
check("retired guide is no longer a post", postBySlug(retired) === undefined, `still in POSTS: ${retired}`);
const redirect = CONTENT_REDIRECTS.find((r) => r.source === `/blog/${retired}`);
check("a redirect exists for the retired URL", redirect !== undefined, `sources: ${CONTENT_REDIRECTS.map((r) => r.source).join(", ")}`);
const destSlug = redirect?.destination.replace("/calculators/", "") ?? "";
check("redirect destination is a live calculator", calcBySlug(destSlug) !== undefined, `destination: ${redirect?.destination}`);
check("no guide body links to the retired URL",
  POSTS.every((p) => !p.body.includes(`/blog/${retired}`)),
  POSTS.filter((p) => p.body.includes(`/blog/${retired}`)).map((p) => p.slug).join(", "));
const blocks = calcBySlug("retaining-wall-blocks-calculator");
const method = blocks?.method ?? [];
check("blocks calculator carries the method", method.length >= 4, `got ${method.length} points`);
check("method states the face-area rule", method.some((m) => m.includes("face area") && m.includes("120 blocks")),
  `method: ${JSON.stringify(method)}`);
check("only the blocks calculator defines a method", CALCULATORS.filter((c) => c.method).length === 1,
  `defined on: ${CALCULATORS.filter((c) => c.method).map((c) => c.slug).join(", ")}`);

console.log("how-to-build refresh");
const build = postBySlug("how-to-build-a-retaining-wall");
const buildBody = build?.body ?? "";
check("post exists", build !== undefined);
check("unattributed 'engineering advisors' quote removed", !buildBody.includes("engineering advisors"));
check("dead NCMA resource link removed", !buildBody.includes("ncma.org/resource/guide-to-segmental-retaining-walls"));
check("NCMA is no longer named as the source of the backfill rule", !buildBody.includes("NCMA's"));
check("backfill lift advice is kept", buildBody.includes("6-8 inch lifts"));

console.log("sitemap source");
const sitemapSrc = read("app/sitemap.ts");
check("sitemap is built from POSTS (retired guide drops out automatically)", sitemapSrc.includes("POSTS"));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
