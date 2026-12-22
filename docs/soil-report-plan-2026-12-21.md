# Soil and septic report for an address, inside Slopeify

Plan written 21 December 2026 (date from the terminal). Source brief: `OpenHelm/docs/tool-review/build-brief-2026-12-21.md`, Product 2. Kept up to date as the build moves; the to-do list is at the end.

## 1. Why this is worth building

- "web soil survey" averages **27,100** US searches a month (Keyword Planner, 12 months to November 2026, competition index 0). "perc test" / "percolation test" average **9,900** (index 5). The full cluster is in `docs/seo_geo_content_plan.md`, section 7.
- The free official tool, USDA Web Soil Survey, makes you find the place on a map, draw an area of interest, open a separate tab, pick a report from a long tree of options and read a table written for soil scientists. It never says what a rating means for a wall or a septic field, and it never connects to a design.
- Slopeify already asks the visitor to choose a backfill and foundation soil from IBC Table 1610.1 classes. Almost nobody knows their USCS class. A lookup that reads the class from the published NRCS horizon data for their address and drops it into the calculator removes the weakest input in the product.

## 2. Competitors (researched 21 Dec 2026)

| Option | Price | Does well | Does badly |
|---|---|---|---|
| USDA Web Soil Survey | Free | Authoritative, every SSURGO table | Area-of-interest workflow, jargon, no plain answer, nothing about walls, slow on mobile |
| SoilWeb (UC Davis) | Free | Fast map, series pages, phone app | Built for soil scientists, no address search on the web map, no engineering reading, no wall or septic summary |
| Land id Pro (soil report layer) | Paid subscription (land buyers) | Maps, parcels, soils in one place | Repackages SSURGO with a lag (their own help page says so), aimed at land buyers, no engineering output |
| Perc test by a soil tester | About $750 to $1,900 typical (Angi, HomeAdvisor); $600 to $800 per Fixr | The only thing a health department accepts | Costs money and a site visit before you know whether the lot is even a candidate |
| Geotechnical report | $1,000s | What an engineer needs for a tall wall | Overkill for a garden wall, weeks of lead time |

What the free official tool lacks, and what we add: an address box that answers in one step, a plain reading of each rating with the NRCS reason codes, the USCS class at the depth a wall base sits, shrink-swell, frost action and corrosion for buried concrete, and a one-click hand-off of those soils into a stability calculation.

## 3. Specification

- **Positioning.** "What is the soil under this address, and what does it mean for a retaining wall or a septic field?" Answered from the USDA soil survey in about two seconds, then carried into the free wall calculator.
- **Target customer.** The Slopeify visitor (homeowner, landscaper, small contractor) planning a wall, and the land buyer or owner asking whether a lot is likely to pass a perc test. The second group is the larger share of "web soil survey" searchers and is not Slopeify's core buyer (see the split rule).
- **Core problem.** The soil class drives earth pressure and bearing, and the septic rating drives whether a lot can be built on, but the data sits behind a tool built for specialists.
- **Promise.** A plain soil reading for an address, with its source and survey date, that you can pass straight into the wall calculator.
- **Primary use case.** Type an address, read the soil, press "Use these soils in the calculator", see the base width and factors of safety for that soil.
- **Free offer.** The lookup and the calculator, no sign-up. A fair-use limit protects the two public services we call.
- **Paid offer.** Unchanged: the $29 Pro design report for one wall. Soil does not get its own paywall in this build (assumption A3).
- **Out of scope.** The soilnote batch report for 75 to 150 sites (builder product, different buyer), accounts and saved sites, any per-address indexed page, perc rates in minutes per inch (NRCS does not publish them and we will not derive one), Canadian or other non-US soil.
- **Limits and entitlements.** 20 lookups per visitor per 10 minutes and 600 per minute across the site, with a 429 and a plain message past either. Public API: same limits, no key.

### User journeys

1. First visit from search: `/soil` hub, address box above the fold, report renders on the same page, shareable as `/soil?q=...` (that URL is `noindex`, canonical `/soil`).
2. From the calculator: a "Look up your soil" link next to the soil selects, returning with the soils set.
3. Returning visitor: the shared or bookmarked `/soil?q=` URL re-runs the lookup (cached for a day server-side).
4. API caller: `GET /api/soil?q=` or `?lat=&lon=` returns JSON with sources, survey date and a calculator URL. `GET /api/soil/openapi.json` describes it.

### Data model

No database. Each lookup is computed from two public services and held in an in-memory TTL cache (geocodes 24 hours, NRCS map units and components 24 hours; SSURGO is refreshed once a year, each October). The report object:

```
{ query, location {lat, lon, matched, via, state}, status,
  mapUnit {mukey, symbol, name, areaSymbol, areaName, surveyDate},
  props {drainage, hydgrp, slopePct, waterTableCm, bedrockCm, flooding, ponding},
  component {name, pct, frostAction, corrosionConcrete, corrosionSteel},
  horizons [{top, bottom, uscs, texture, ksat, lep}],
  septic {rating, reasons[]}, slab/basement/roads {rating, reasons[]},
  wall {backfillSoilId, foundationSoilId, basisBackfill, basisFoundation, shrinkSwell, notes[]},
  calculatorUrl, sources[], retrievedOn }
```

### Integrations

- USDA NRCS Soil Data Access, `POST https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest`, `format: JSON+COLUMNNAME`. Verified live on 21 Dec 2026: `SDA_Get_Mukey_from_intersection_with_WktWgs84`, and the `mapunit`, `legend`, `sacatalog`, `muaggatt`, `component`, `cointerp`, `chorizon`, `chunified`, `chtexturegrp` tables with the columns used below.
- U.S. Census Bureau geocoder, `geographies/onelineaddress` is not needed; `locations/onelineaddress?benchmark=Public_AR_Current` returns `addressComponents.state`, verified live.
- Sentry (existing `slopeify_web`) through `lib/observability.ts` for upstream failures.

### API surface

- `GET /api/soil?q=<address or "lat, lon">` or `?lat=..&lon=..`
- 200: report. 400 `bad_input`, 404-class outcomes are 200 with a `status` (`not_located`, `no_map_unit`, `outside_us`, `unrated`) because a lookup that finds nothing is a valid answer. 429 `rate_limited` with `Retry-After`. 502 `upstream_unavailable` naming the service.
- Every response: `sources` with URLs, `surveyDate`, `retrievedOn`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`.
- `GET /api/soil?sandbox=1` returns a recorded real response (recorded on the date it states) so integrators can build without spending the shared allowance.
- `GET /api/soil/openapi.json`, and the endpoint is listed in `/llms.txt` with its limits and price (free).
- MCP: deferred (section 6).

## 4. How the soil becomes calculator inputs

Single source of truth: the IBC classes already in `lib/soil.ts`. The lookup only chooses an id.

1. Take the dominant major component of the map unit.
2. Read its horizons with the representative USCS class (`chunified.rvindicator = 'Yes'`, else the first listed).
3. Leaf litter (O horizons) and the surface topsoil (an A horizon starting at 0 cm) are skipped for both picks: they are stripped before a wall is built and never used as backfill. Found on real data on 21 Dec 2026, where forest topsoil in Buncombe County, NC is classed OL. Organic material that reaches the base depth still raises an "engineer needed" note.
4. **Foundation soil** = the most conservative class (lowest IBC 1806.2 bearing, then highest lateral load) among horizons that overlap 30 to 90 cm (about 1 to 3 ft), where a wall base sits.
5. **Backfill, if you reuse the native soil** = the most conservative class (highest IBC 1610.1 active load) among horizons that overlap 0 to 120 cm.
6. USCS to Slopeify class: GW, GP to `gravel`; SW, SP to `sand`; GM to `silty-gravel`; SM to `silty-sand`; SC and GC to `clayey-sand` (GC is not in our table, so the conservative neighbour is used and said); ML, CL to `silt-clay`; CH, MH to `fat-clay`; OL, OH, PT to `fat-clay` with a "organic soil, engineer needed" flag. A dual class (SP-SM, CL-ML) takes the more conservative half, which matches how IBC 1610.1 groups duals.
7. Shrink-swell from the linear extensibility percent: under 3 low, 3 to 6 moderate, 6 to 9 high, over 9 very high (NRCS soil properties guide). High or very high adds a clear warning and a suggestion to use clean granular backfill.
8. Never auto-switched: "restrained" and "saturated". A shallow water table or shallow bedrock is shown as a note, because the right response is drainage or a site visit, not a different default.
9. State for cost and permit comes from the Census match, or from the first two letters of the NRCS survey area symbol for a coordinate lookup.

The calculator URL carries `b`, `f`, `st` plus `mu` (map unit key) and `sq` (the query) so the calculator can show "Soils from the USDA survey for ..." and link back.

## 5. Technical plan

- `lib/soil-survey/` (TypeScript port of soilnote `sda.js`, `geocode.js`, `soil.js`, `parse.js` single-site part, `ttl-cache.js`, `ratelimit.js`, `pool.js`), plus new `horizons.ts`, `wall-soil.ts`, `lookup.ts`, `api.ts`.
- `app/api/soil/route.ts` (Node runtime, dynamic), `app/api/soil/openapi.json/route.ts` (static).
- `app/soil/page.tsx` hub with `components/SoilLookup.tsx` (client) and `components/SoilReport.tsx`.
- Calculator: read `mu`/`sq`, keep them in the URL, show the provenance line, link "Look up your soil".
- Content: three guides in `lib/posts.ts`, a `soil` cluster in `lib/post-clusters.ts`, sitemap entries for `/soil`, `revalidate = 604800` on static pages.
- Tests (tsx, same runner): replayed real NRCS and Census responses recorded on 21 Dec 2026 (soilnote's pattern), USCS mapping, horizon picking, input parsing, rate limiter, route handler errors, calculator URL round trip.

### Error branches

| Case | What the visitor sees |
|---|---|
| First visit, empty box | Address box, three real example addresses as buttons, no fake result |
| Invalid input (too short, DMS, swapped lat/lon, outside US) | Inline message, no call made |
| Address not found | "The Census geocoder found no match", tips, offer to paste coordinates |
| Geocoder or NRCS down | "The USDA soil service did not answer", retry button, Sentry message |
| No map unit (water, unmapped) | Says so, no calculator hand-off |
| Urban land or pits (unrated, no USCS) | Says NRCS gives no rating, explains why, calculator link without soil |
| Rate limited | 429 with the wait time |
| Payment failure / expired session | Unchanged existing Pro flow |

### Priorities

- Must: lookup API, report UI, calculator hand-off, tests, hub, three guides, sitemap.
- Important: OpenAPI and llms.txt entry, sandbox response, provenance line in the calculator, Sentry capture.
- Secondary (deferred if time runs short): soil record printed in the Pro PDF, MCP tool, map preview.

## 6. Deferred / not in this build

- Soil provenance in the paid Pro PDF (the PDF still uses the soils the buyer chose, which the lookup set).
- MCP server tool for the soil lookup.
- Batch lookups (soilnote's 150-site report). Different buyer.
- A map of the map unit polygon.
- Accounts, saved sites, alerts.

## 7. Assumptions (no one to ask, so recorded here)

- A1. Production branch is `master` (Helm7 product `prd_gbv36h8c9hcv0a9pzwst`, live at www.slopeify.com). Work is done in a separate worktree because the main checkout holds someone's uncommitted October work, which is left untouched.
- A2. The lookup reads the dominant component only. Minor components are listed, not mixed in. This is how Web Soil Survey's "dominant condition" works and is stated on the page.
- A3. No paid soil tier. The lookup is the top of the funnel for the calculator and the $29 report; the land-buyer audience it also attracts is better served by a standalone product if it shows up (split rule).
- A4. Fair-use limit of 20 per 10 minutes per visitor is generous for a person and stops scraping of two free public services. No API key because there is nothing to bill.
- A5. No perc rate is derived. We show NRCS's septic absorption rating, its reasons and the saturated hydraulic conductivity of the slowest layer, and say a perc test is still required by the health department.
- A6. Brief says "use Helm7 for database and auth". Slopeify has neither and the brief says to keep the calculator database-free, so none are added.

## 8. Split rule and stop rule

- **Split rule.** If `/soil` and the soil guides draw traffic that never reaches the calculator (soil_lookup events with no calculator_used in the same session below 10 percent after 60 days), plan a standalone soil site for land buyers and move the guides there with redirects.
- **Stop rule.** Hub and three guides first published 21 Dec 2026. Terms to watch in Search Console: "web soil survey", "usda web soil survey", "nrcs soil survey", "perc test", "percolation test", "what is a perc test", "perc test cost", "soil bearing capacity". Check on **19 February 2027**. If they show no impressions, stop or split.

## 9. To-do

- [x] Brief read, Slopeify and soilnote surveyed, SDA and Census verified live
- [x] Keyword Planner pull, competitor check
- [x] This plan
- [x] Port data access to `lib/soil-survey/`, add horizons and wall mapping
- [x] API route, OpenAPI, llms.txt
- [x] Hub page, lookup UI, calculator hand-off
- [x] Tests with recorded real responses; typecheck, lint, build
- [x] Content plan section, three guides, cluster, sitemap
- [x] Copy checks, critical review
- [x] Cheap-model browser E2E, fixes (7 of 8 passed first time; mobile header overflow fixed, it predated this work)
- [x] Commit, push to master, check the deploy
- [x] Privacy fixes checked on the live site (22 Dec): no address in any GA hit, share link carries only the map unit
- [x] Redaction ported to the canonical OpenHelm analytics copy; `/privacy` now describes GA and Sentry
- [x] NeverPrompted on all three guides (22 Dec): no mark detected; style scores 25, 22 and 15 out of 100
- [x] Sitemap resubmitted; `/soil` and two guides indexed, the bearing capacity guide crawled but not yet indexed
- [ ] Owner: request indexing for the bearing capacity guide in Search Console if it is still out in a week
- [ ] Owner: apply the stop and split rules on 19 February 2027
- [ ] Owner (optional): mark `soil_to_calculator` as a key event in GA4

## Changes during the build (2026-12-21)

- **Topsoil rule widened.** Older surveys name layers H1, H2 rather than A, B. A surface layer up to 30 cm thick is now treated as topsoil whatever its name (Dallas, Houston Black: backfill now read from H2).
- **Slab rating fixed.** NRCS names the rule "ENG - Dwellings W/O Basements", not "Without". The query inherited from soilnote matched nothing, so houses without basements showed no reasons. Fixed, with a regression test.
- **Swapped coordinates.** "-82.55, 35.59" now says the pair looks swapped and offers the corrected order, instead of "outside the U.S.".
- **Layer depths** are shown in inches with centimetres in brackets.
- **Copy checks.** WatermarkRemoverPro (local, open reference key) on a sample of guide prose: no mark found, AI-tell score 31 ("watch", from sentence-opener repetition only), classifier "human". NeverPrompted was not available in this session, so it was not run.
- **Mobile header.** The header overflowed a 375px screen before this work (435px on the live site) and more with the new link. Below the small breakpoint the header now shows Calculators, Guides and Find a pro; By state, Soil report and Feedback stay in the footer.
