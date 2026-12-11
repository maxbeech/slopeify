# Link and keyword sweep, 2026-12-11

Evidence: Search Console `sc-domain:slopeify.com` (90 days) and Keyword Planner (US, 12 months). Details and the keyword corrections are in `docs/seo_geo_content_plan.md` sections 6 to 8. Nothing here was noindexed, redirected or deleted. Items under "Proposals" are for a human to approve.

## Done in this change

- **Titles and descriptions** rewritten for the 14 guides and 2 calculators that rank at positions 6 to 17 but earn almost no clicks. All titles are 60 characters or fewer, descriptions 155 or fewer.
- **Primary keywords** corrected on eight guides so no two guides chase the same query (tiered vs terraced, CMU vs engineering basics) and each one targets the phrase people use.
- **Internal links** are now data-driven: `lib/post-clusters.ts` defines six topic clusters. Every guide shows its cluster neighbours first in "Related guides", `/blog` has a topic strip, each calculator lists the guides that belong with it, and `/calculators` groups guides by topic instead of the first eight posts.
- **Orphan fixed:** `how-much-gravel-for-a-retaining-wall` had no inbound links. It is now in three clusters.
- **Broken link fixed:** the gravel guide linked to `/blog/retaining-wall-repair`, which does not exist on the branch the site builds from. It now links the drainage guide.
- **Test:** `test/post-clusters.test.mts` is part of `npm test`.

## Proposals (not applied)

1. **Merge `main` into `master`, or pick one deploy branch.** `origin/main` and `origin/master` have diverged. The live site builds from `master`; `main` holds a retaining-wall-repair guide and a change that folds the block-count guide into the calculator, neither live. "retaining wall repair" is a 1,900 a month term in the plan. Someone should decide which branch is canonical before more content lands on either.
2. **Canonicalise `slopeify.com` to `www.slopeify.com`.** Search Console shows impressions on non-www URLs as well. Check the redirect at the host. Not touched here.
3. **`how-many-retaining-wall-blocks` vs `/calculators/retaining-wall-blocks-calculator`.** The guide and the calculator target the same intent ("how many blocks"). `main` already folds the guide into the calculator. If that lands, 301 the guide to the calculator and keep the slug out of the sitemap. Wait for the branch decision in item 1.
4. **`terraced-retaining-walls` vs `tiered-retaining-wall-spacing`.** Different primary keywords now, but the topics overlap heavily. If tiered is still under position 20 in April 2027, fold it into the terraced guide with a 301.
5. **`retaining-wall-cost-per-linear-foot` (1 inbound link before, 39 impressions).** Thin demand (170 searches a month). Candidate to fold into `how-much-does-a-retaining-wall-cost` as a section if it has no clicks by April.
6. **New pages worth writing, only if spring data confirms:** retaining wall weep holes (720, index 10), drainage pipe (1,000), and the repair guide from item 1. Not written in this sweep.
7. **State pages** (51) take their impressions at positions 5 to 10 but carry little query diversity. Keep. Review in March 2027.
