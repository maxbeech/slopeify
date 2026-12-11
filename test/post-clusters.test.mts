// Guards the topic clusters and the on-page SEO rules for guides: every cluster
// slug is a real post, every post sits in a cluster, no body links to a guide
// that does not exist, titles and descriptions fit a search result, and no two
// guides chase the same primary keyword.
import { POSTS } from "../lib/posts.ts";
import { CALCULATORS } from "../lib/calculators.ts";
import { POST_CLUSTERS, clusterGuides, guidesForCalculator, unclusteredPosts } from "../lib/post-clusters.ts";

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.error(`  FAIL ${name} ${detail}`); }
}

const slugs = new Set(POSTS.map((p) => p.slug));
const calcSlugs = new Set(CALCULATORS.map((c) => c.slug));

console.log("clusters");
for (const c of POST_CLUSTERS) {
  const missing = c.posts.filter((s) => !slugs.has(s));
  check(`${c.id}: every slug is a real post`, missing.length === 0, missing.join(","));
  check(`${c.id}: hub is the first post`, c.posts[0] === c.hub, c.hub);
  const badCalc = c.calculators.filter((s) => !calcSlugs.has(s));
  check(`${c.id}: every calculator slug is real`, badCalc.length === 0, badCalc.join(","));
}
check("every post is in a cluster", unclusteredPosts().length === 0, unclusteredPosts().join(","));
check("every post gets at least 3 cluster guides", POSTS.every((p) => clusterGuides(p.slug).length >= 3),
  POSTS.filter((p) => clusterGuides(p.slug).length < 3).map((p) => p.slug).join(","));
check("a post never lists itself", POSTS.every((p) => !clusterGuides(p.slug).some((g) => g.slug === p.slug)));
check("every calculator has topic guides", CALCULATORS.every((c) => guidesForCalculator(c.slug).length >= 3),
  CALCULATORS.filter((c) => guidesForCalculator(c.slug).length < 3).map((c) => c.slug).join(","));

console.log("inbound links and broken links");
const inbound: Record<string, number> = {};
const broken: string[] = [];
for (const p of POSTS) {
  for (const m of p.body.matchAll(/\]\(\/blog\/([^)#\s]+)/g)) {
    inbound[m[1]] = (inbound[m[1]] || 0) + 1;
    if (!slugs.has(m[1])) broken.push(`${p.slug} -> ${m[1]}`);
  }
}
check("no post body links to a missing guide", broken.length === 0, broken.join("; "));
const inboundFromClusters = (s: string) => POSTS.filter((p) => p.slug !== s && clusterGuides(p.slug, 99).some((g) => g.slug === s)).length;
check("every post has an inbound link from a body or a cluster", POSTS.every((p) => (inbound[p.slug] || 0) + inboundFromClusters(p.slug) >= 2));

console.log("titles, descriptions, keywords");
check("titles fit 60 characters", POSTS.every((p) => p.title.length <= 60), POSTS.filter((p) => p.title.length > 60).map((p) => `${p.slug}:${p.title.length}`).join(","));
check("descriptions fit 155 characters", POSTS.every((p) => p.description.length <= 155), POSTS.filter((p) => p.description.length > 155).map((p) => `${p.slug}:${p.description.length}`).join(","));
const seen = new Map<string, string>();
const dupes: string[] = [];
for (const p of POSTS) {
  const k = p.keyword.toLowerCase();
  if (seen.has(k)) dupes.push(`${k}: ${seen.get(k)} + ${p.slug}`);
  seen.set(k, p.slug);
}
check("no two guides share a primary keyword", dupes.length === 0, dupes.join("; "));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
