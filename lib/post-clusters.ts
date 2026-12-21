// Topic clusters: one data file that drives the "keep reading" blocks on every
// guide, the topic index on /blog, and the guide lists on calculators. Add a
// new post to a cluster here and every hub, spoke and calculator picks it up.
// test/post-clusters.test.mts keeps every slug real and every post reachable.
import { POSTS, type Post } from "@/lib/posts";

export interface PostCluster {
  id: string;
  label: string;
  blurb: string;
  hub: string; // the guide that owns the cluster's head keyword
  posts: string[]; // post slugs, hub first
  calculators: string[]; // calculator slugs that belong with this topic
}

export const POST_CLUSTERS: PostCluster[] = [
  {
    id: "soil",
    label: "Soil and septic",
    blurb: "What the USDA soil survey says about your lot, and what it means for a wall or a septic field.",
    hub: "web-soil-survey-guide",
    posts: [
      "web-soil-survey-guide",
      "perc-test",
      "soil-bearing-capacity-by-soil-type",
      "retaining-wall-soil-and-backfill",
    ],
    calculators: ["retaining-wall-base-calculator"],
  },
  {
    id: "cost",
    label: "Cost and materials",
    blurb: "What a wall costs and how much material it takes.",
    hub: "how-much-does-a-retaining-wall-cost",
    posts: [
      "how-much-does-a-retaining-wall-cost",
      "retaining-wall-cost-per-linear-foot",
      "segmental-block-vs-poured-concrete-vs-timber",
      "railroad-tie-retaining-wall",
      "how-many-retaining-wall-blocks",
      "how-much-gravel-for-a-retaining-wall",
    ],
    calculators: ["retaining-wall-cost-calculator", "retaining-wall-blocks-calculator", "timber-retaining-wall-calculator"],
  },
  {
    id: "design",
    label: "Design and engineering",
    blurb: "Base width, loads, reinforcement and footings.",
    hub: "retaining-wall-engineering-basics",
    posts: [
      "retaining-wall-engineering-basics",
      "gravity-retaining-wall-sizing",
      "gravity-vs-cantilever-retaining-walls",
      "cmu-retaining-wall-design",
      "retaining-wall-surcharge-explained",
      "when-do-you-need-geogrid",
      "retaining-wall-soil-and-backfill",
      "retaining-wall-footing-depth",
      "retaining-wall-design-software",
    ],
    calculators: ["retaining-wall-base-calculator", "concrete-retaining-wall-calculator"],
  },
  {
    id: "slopes",
    label: "Slopes and tiers",
    blurb: "Building on a slope, and when to split one tall wall into several.",
    hub: "retaining-wall-on-slope",
    posts: [
      "retaining-wall-on-slope",
      "terraced-retaining-walls",
      "tiered-retaining-wall-spacing",
      "retaining-wall-drainage",
      "when-do-you-need-geogrid",
    ],
    calculators: ["retaining-wall-base-calculator"],
  },
  {
    id: "build",
    label: "Building a block wall",
    blurb: "Choosing blocks and building the wall step by step.",
    hub: "how-to-build-a-retaining-wall",
    posts: [
      "how-to-build-a-retaining-wall",
      "segmental-retaining-wall-blocks",
      "types-of-retaining-walls",
      "how-many-retaining-wall-blocks",
      "how-much-gravel-for-a-retaining-wall",
    ],
    calculators: [
      "retaining-wall-blocks-calculator",
      "segmental-block-retaining-wall-calculator",
      "boulder-retaining-wall-calculator",
    ],
  },
  {
    id: "drainage-failure",
    label: "Drainage, failure and upkeep",
    blurb: "Why walls fail, and how to keep water from doing it.",
    hub: "retaining-wall-drainage",
    posts: [
      "retaining-wall-drainage",
      "why-retaining-walls-fail",
      "retaining-wall-maintenance-checklist",
      "retaining-wall-soil-and-backfill",
      "how-much-gravel-for-a-retaining-wall",
    ],
    calculators: ["retaining-wall-base-calculator"],
  },
  {
    id: "permits",
    label: "Permits and setbacks",
    blurb: "When you need a permit, and how close to a house you can build.",
    hub: "do-i-need-a-permit-for-a-retaining-wall",
    posts: [
      "do-i-need-a-permit-for-a-retaining-wall",
      "retaining-wall-permit-guide",
      "retaining-wall-near-foundation",
      "retaining-wall-surcharge-explained",
    ],
    calculators: ["retaining-wall-base-calculator"],
  },
];

const bySlug = new Map(POSTS.map((p) => [p.slug, p]));

export function guidesBySlugs(slugs: string[]): Post[] {
  return slugs.map((s) => bySlug.get(s)).filter((p): p is Post => Boolean(p));
}

export function clustersForPost(slug: string): PostCluster[] {
  return POST_CLUSTERS.filter((c) => c.posts.includes(slug));
}

/** Guides in the clusters a post belongs to, de-duplicated, never itself. */
export function clusterGuides(slug: string, limit = 6): Post[] {
  const seen = new Set<string>([slug]);
  const out: Post[] = [];
  for (const c of clustersForPost(slug)) {
    for (const s of c.posts) {
      if (seen.has(s)) continue;
      seen.add(s);
      const p = bySlug.get(s);
      if (p) out.push(p);
    }
  }
  return out.slice(0, limit);
}

/** Guides that belong with a calculator, hubs first. */
export function guidesForCalculator(calcSlug: string, limit = 6): Post[] {
  const cs = POST_CLUSTERS.filter((c) => c.calculators.includes(calcSlug));
  const seen = new Set<string>();
  const out: Post[] = [];
  for (const c of cs) {
    for (const s of [c.hub, ...c.posts]) {
      if (seen.has(s)) continue;
      seen.add(s);
      const p = bySlug.get(s);
      if (p) out.push(p);
    }
  }
  return out.slice(0, limit);
}

/** Posts no cluster mentions. The test keeps this empty. */
export function unclusteredPosts(): string[] {
  const all = new Set(POST_CLUSTERS.flatMap((c) => c.posts));
  return POSTS.map((p) => p.slug).filter((s) => !all.has(s));
}
