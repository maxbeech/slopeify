# Changelog

## 2026-12-25: Sentry noise

- The `removeChild` and missing `<body>` errors on blog pages come only from the SEBot audit crawler, which strips elements from the page. They are no longer filed when the browser says it is a crawler; a person's browser still reports them. The rules live in `lib/sentry-client-noise.ts`, the copy every product shares (canonical source in `_services`).

## 2026-12-22: Privacy policy matches what the site runs

### Changed
- `/privacy` said there were no analytics and no tracking cookies, while Google Analytics was live. It now describes Google Analytics (events, `_ga` cookies, opt-out), Sentry error reports and feedback, and what a share link carries.
- The GA address redaction is now in the canonical OpenHelm analytics copy, so re-running its installer keeps it.

## 2026-12-21: Soil and septic report

### Added
- `/soil`: type a U.S. address or decimal coordinates and get the USDA NRCS soil survey in plain English: map unit and survey date, drainage, depth to water and rock, hydrologic group, the septic drain field rating with NRCS reasons, other building ratings, the main soil's layers, and the USCS soil class for a wall's base and backfill. "Use these soils in the wall calculator" opens the calculator with those soils and the state set, and the calculator says where they came from.
- `/api/soil` (free, no key, 20 requests per 10 minutes per client, structured errors `bad_input`, `rate_limited`, `upstream_unavailable`, `?sandbox=1`) and `/api/soil/openapi.json` with pricing and sources. Responses cache for a day at the edge. Upstream failures go to Sentry.
- `lib/soil-survey/`: Soil Data Access and Census geocoder clients with timeouts, retries, caches and a request budget, ported from soilnote and extended with soil layers and the wall soil mapping.
- Guides: `/blog/web-soil-survey-guide`, `/blog/perc-test`, `/blog/soil-bearing-capacity-by-soil-type`, in a new "Soil and septic" cluster. Section 9 of `docs/seo_geo_content_plan.md` holds the Keyword Planner data, ownership, and the stop and split rules.
- `test/soil-survey.test.mts` (in `npm test`): replays real NRCS and Census responses recorded on 2026-12-21 (`test/fixtures/soil-real.json`; re-record with `npx tsx scripts/record-soil-fixtures.mts`).
- "Soil report" in the header and footer, `/soil` in the sitemap, the API in `llms.txt`, and a soil section on `/methodology`.

### Changed
- `llms.txt` no longer says the site has no public API.
- Privacy: the address typed on `/soil` is never put in the calculator link (only the NRCS map unit key is; the address waits in this tab's sessionStorage), and `q`, `sq`, `address`, `lat` and `lon` are redacted from everything sent to GA: page views, custom events and gtag's own `page_location`/`page_referrer`, which are now set redacted at init and before every event (`lib/openhelm-analytics.tsx`, `test/soil-analytics-privacy.test.mts`). `/privacy` explains where a lookup goes.
- The API's fair-use limit buckets IPv6 clients by /64 and unwraps IPv4-mapped addresses, so rotating addresses inside one allocation does not reset it.

## 2026-12-16: Calculator call-to-action after the guide intro

### Changed
- Guides now show the "Design your wall in 30 seconds" calculator call-to-action directly after the intro, as well as at the end. Before this, the only calculator call-to-action sat after the last section, and the 175 guide landings in the 28 days to 15 December 2026 produced 11 key events (about 6%) against about 80% on the base calculator page's own landings. The block moved to `components/DesignWallCta.tsx` so both placements share one definition; copy and links are unchanged.
- Measured by GA4 `calculator_used` and key events on guide landing pages. Baseline in the Funnel Actions table.

## 2026-12-15: Retaining wall design software guide

### Added
- `/blog/retaining-wall-design-software`: free calculator versus paid design tools, with a worked 4 ft and 6 ft example from the sizing engine. Listed in the design cluster in `lib/post-clusters.ts`.

## 2026-12-11: Link and keyword sweep

### Changed
- Retitled and rewrote descriptions for 14 guides and 2 calculators that rank at positions 6 to 17 with almost no clicks (surcharge, geogrid, near-foundation, footing depth, tiered, terraced, backfill, gravity, CMU, segmental, how-to-build, cost, cost per linear foot, gravel; cost and block calculators). Titles are 60 characters or fewer, descriptions 155 or fewer.
- Corrected primary keywords on eight guides so none compete (tiered vs terraced, CMU vs engineering basics) and each uses the phrase people search.
- Removed a link to `/blog/retaining-wall-repair`, which does not exist on this branch, from the gravel guide.

### Added
- `lib/post-clusters.ts`: six topic clusters feeding "Related guides" on each post, a topic strip on `/blog`, guide lists on each calculator and grouped guides on `/calculators`. The gravel guide no longer has zero inbound links.
- `test/post-clusters.test.mts` (in `npm test`): real slugs, no broken guide links, no orphans, title and description lengths, unique primary keywords.
- `docs/link-keyword-sweep-2026-12-11.md` (proposals) and sections 6 to 8 of `docs/seo_geo_content_plan.md` (Search Console data, corrections, ownership).

## 2026-11-10: Refresh gravity vs cantilever and engineering basics guides

### Changed
- **Gravity vs cantilever** is refreshed from the content inventory (REFRESH verdict, position 8.7 on 107 impressions). The cost takeaway now derives from the base-area relation (base scales with height, so area scales with height squared) instead of an unsupported "triples" figure. The tight-lot example is labelled as illustrative, with the unsourced "40% more" figure removed. The CMHA passage is paraphrased, not presented as a quotation. Dated 2026-11-10.
- **Retaining wall engineering basics** is refreshed (REFRESH verdict, position 9.7 on 56 impressions). Removed an unattributed "engineering advisors" quote. Softened the "double or triple" water-pressure claims. The worked example now notes that holding the wall weight fixed makes the 1.74 overturning factor a conservative lower bound. Dated 2026-11-10.

### Added
- Regression checks for both refreshes in `test/content-refresh.test.mts`.

## 2026-11-06: active return measurement

- Record first measured visits and intentional returns using the shared three-hour, seven-day browser contract.
- Preserve the product analytics boundary and add regression tests for passive tabs, continuous sessions, consent and storage errors.

## 2026-10-25: Stop reporting scanner probes as errors

- **Why.** Crawlers and exploit scanners POST to a page with `Accept: text/x-component`, a made-up `Next-Action` id and an `x-middleware-subrequest` header. Next.js refuses the request, then throws `Invariant: Expected RSC response, got text/plain` and Sentry opened an issue for each. Nothing was wrong with the app.
- **Change.** `lib/sentry-probe-filter.ts` (`isScannerProbeEvent`) drops exactly that error when the request is a POST carrying an RSC or action marker. It runs first in `beforeSend` in `lib/sentry-options.ts`. Any other error, including other invariants, still reports. This app has no proxy file, so it relies on Next 16 ignoring the header from outside.
- **Tests.** The filter and `sharedSentryOptions().beforeSend` are covered in the probe filter test.

## 2026-10-21: Refresh permit, methodology and Georgia pages from the content inventory

### Changed
- **Retaining wall permit guide** is refreshed: the surcharge wording now matches the model-code exemption (4 ft or less with no surcharge is usually exempt; a surcharge removes the exemption at any height, with engineering set locally). The 4 ft height table row and the worked example follow the same rule. Dated 2026-10-21.
- Removed an unattributed "engineering advisors" quote and a Montgomery County citation whose page does not state the permit thresholds, inspections or documents the guide attributed to it. The guide now cites the City of Port Townsend's IRC guidance for the exemption wording.
- **Methodology** limits paragraph: the retaining-wall section is cited as IRC R404.4 / IBC §1807.2 (was R404.1, which is the foundation-wall section), and the surcharge wording matches the exemption above.
- **State pages**: the permit card cites IRC R404.4 / IBC §1807.2 and states the no-surcharge exemption. Georgia gets a state-specific note (2018 IBC/IRC with Georgia amendments, effective 1 January 2020, per DCA) and an accurate code string. The optional `note` field on `StateInfo` renders only when set.

### Added
- `test/content-refresh.test.mts` pins these corrections; run by `npm test`.

## 2026-10-20: Keyword field on every guide

### Added
- `keyword` on the `Post` interface in `lib/posts.ts`, set on all 24 guides to the primary search keyword recorded in the Content Log. Used by the on-page SEO audit; not rendered.

## 2026-10-15: Refresh five guides from the content inventory

### Changed
- **Retaining wall surcharge, when you need geogrid, gravity wall sizing, retaining wall near a foundation, and block vs concrete vs timber** guides are refreshed. Each now has an accurate permit-exemption statement (4 ft or less and no surcharge), an accurate reference for the 45-degree excavation line, and clearly labelled hypothetical examples instead of anecdotes presented as real cases.
- Removed quotes and citations that could not be traced to a source (a CROSS report number, "engineering advisors" quotes, an NAHB share figure, a CMHA "since 1993" claim) and marked price, density and strength figures as typical or illustrative.
- Visible dates on those five guides move to 2026-10-15.


The $29 report can now be bought and delivered. Checkout stays off until it is fully configured, so nobody can pay for a report we cannot deliver.

### Added
- **The report.** Built by the real engine (`designWall()`) from the buyer's wall: result at a glance, inputs, cross-section with dimensions, the full earth-pressure and stability calculation sheet with the numbers worked through, footing depth, geogrid (when needed), permit, notes, materials and cost, and the code references. On screen at `/report` and as a PDF, both drawn from one model (`lib/report/model.ts`).
- **Verified success path.** `/report` re-reads the Checkout Session from Stripe and shows the report only if it is paid, in payment mode, with our price. Otherwise it shows a waiting, failed or not-found screen. `GET /api/report/pdf` runs the same check on every download.
- **Webhook** `POST /api/stripe/webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`: signature checked on the raw body, event id claimed and released on failure, 500 so Stripe retries, other products' events ignored by price id. It emails the PDF through the existing `lib/openhelm-mail.ts`, keyed on the session id so a repeat is never sent twice.
- **Dependency:** `pdf-lib` 1.17.1 (MIT, pure JS, no native or file-system access, so it bundles under Next with no config). Nothing in the repo made PDFs; the free page uses the browser's print.
- Tests: `report-checkout`, `report-pdf` and `stripe-webhook` suites (see `npm test`).

### Changed
- **Checkout** now takes the wall (`POST /api/checkout` with `{ wall }`), stores it in `metadata.wall`, returns to `/report` after payment and back to `/pricing` with the same wall on cancel. It needs `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` and `STRIPE_WEBHOOK_SECRET`; without all three it answers 503.
- **Pricing page** shows one of three honest states: payments not connected (one sentence), no wall chosen yet (link to the calculator), or a working button naming the wall. It now renders per request because it reads the environment and the URL.
- **Calculator** has a "Get the Pro design report for this wall" link that carries the inputs.
- Verdict, permit headline and next-step wording moved to `lib/result-text.ts`, and the cross-section geometry to `lib/wall-section.ts`, so the results panel, the report and the PDF share them. Output of the on-screen diagram checked identical before the fix below.
- Privacy page says where the wall and the email go.
- README: the "known gap" warning is replaced by how fulfilment works, the env table, the webhook setup and a test-mode purchase script.

### Fixed
- The cross-section's base-width label ("2' base") was cut off at the bottom of the frame on every wall. The frame now has room for it.

### Security
- The Stripe session id unlocks the report, so it is treated as a credential. GA's `transaction_id` is now a SHA-256 of it (`transactionIdFor`), and `/api/checkout/status` no longer returns the raw id; the browser refuses to forward anything session-id-shaped. Page views drop `session_id` from `page_path`/`page_location` (`lib/openhelm-analytics.tsx`, a local change to port to the canonical copy).
- `/report` and `/api/report/*` send `Referrer-Policy: no-referrer` (header via `next.config.ts`, plus the page's meta tag and the PDF route's own header).
- `/report` (and a legacy `/pricing` success return) removes `session_id` from the address bar with `history.replaceState` once rendered, keeping the report and its download link on screen.
- Reloading the clean `/report` keeps the report: the first load stores the id in this tab's `sessionStorage` (`slopeify:report:session_id`), and `ReportRecovery` rebuilds the report through the `recoverReport` Server Action, so the id travels in a POST body, not a URL, and is not logged. With storage blocked or empty it shows "not found" as before, without throwing; the emailed link still reopens the report.
- Tests: `session-id-privacy` suite.

### Not done
- No database or purchase table: Stripe is the record. Event-id dedupe is in memory per process; the mail idempotency key is what holds across restarts.
- `/report` is private and `noindex`, so it is deliberately not in the sitemap.

## 2026-10-10: Machine-readability foundations

- **llms.txt.** `/llms.txt` was a 404. It is now generated from the calculator, guide and state lists in `lib/llms.ts`, so its links cannot drift from the site. It states that there is no public API.
- **AI crawlers.** `robots.txt` now names GPTBot, ClaudeBot, PerplexityBot, Google-Extended and CCBot as allowed, alongside the catch-all.
- **Offers.** Home-page `WebApplication` JSON-LD lists both offers that the pricing page shows: the free calculator and the $29 Pro design report.
- **Tests.** `test/geo-surfaces.test.mts` covers the llms.txt links and H1, and the robots policy.
- **WebSite schema.** Removed the `SearchAction` that pointed at `/calculators?q=`. That page has no search, so the schema advertised a search the site does not offer.

## 2026-10-07: Sentry scrubber security pass

- **Long secrets.** JWTs, bearer tokens, vendor keys (`sk_`, `whsec_`, `hlm_sk_`, `sntrys_`) and `key=value` secrets of any length are now redacted whole. The old bounded patterns left the tail of anything longer than their limit.
- **Truncation.** The 10k cut backs up to the previous delimiter, so half a secret can never survive at the boundary.
- **Encodings, URLs and key names.** URL queries and fragments (OAuth and magic-link tokens), percent-encoded emails, `Bearer%20...`, `token%3D...`, escaped JSON, `Authorization: Basic ...`, connection-string credentials and keys such as `passwd`, `pwd`, `jwt` and `Set-Cookie` are covered at any depth.
- **Fail closed, no bypass.** Events, transactions, breadcrumbs and logs are dropped if scrubbing throws. A second deep pass scrubs stack-frame vars, spans, contexts and tags, feedback events included (only the reporter's own `contexts.feedback` and user are kept).
- **Tests.** `test/scrub-hardening.test.mts` covers long JWTs, varied key lengths, secrets straddling the truncation boundary, hostile 20k strings, key variants and fail-closed behaviour.

## 2026-10-07

### Fixed: feedback events no longer bypass the Sentry scrubber
- User feedback used to return early and skip all scrubbing. Now only `contexts.feedback` and `user` (the reporter's own name, email and message) are kept; breadcrumbs, request, tags, extra and other contexts are scrubbed as normal. Tested.

## 2026-10-06

### Changed: Sentry hardening and project fix
- Errors, logs and feedback go to `slopeify_web` (was `retaincalchq_web`).
- `captureServerError` and `captureServerMessage` now keep only ids, codes, counts and booleans; free text is dropped.
- The header "Feedback" control is visible on mobile too; `openFeedbackForm` is tested.
- Event `logentry` and transaction names are scrubbed; the global error page is styled and reports the crash.

### Added: Sentry to the Maxed Labs standard (project `slopeify_web`)
- Errors, logs and user feedback now go to `slopeify_web`. One shared options helper
  (`lib/sentry-options.ts`) feeds the browser, server and edge inits; the old
  `sentry.server.config.ts` and `sentry.edge.config.ts` are gone.
- `lib/scrub.ts` scrubs events, logs, breadcrumbs and transactions: emails, phone numbers,
  tokens, API keys and secret-looking fields are masked, query strings are stripped. It uses
  linear-time patterns, truncates long strings and drops the payload if scrubbing fails.
- `lib/observability.ts` (`captureServerError`) now reports the checkout routes and the
  client checkout handlers, plus a new `app/error.tsx` boundary. Context is ids and codes only.
- "Send feedback" in the header and footer opens Sentry's form; the old floating button is gone.
- Source maps upload at build when `SENTRY_AUTH_TOKEN` is set; the tunnel route is randomised.
- New tests: `test/sentry-scrub.test.mts`, `test/feedback-and-capture.test.mts`.

## 2026-09-30

### Changed: hosting moved from Vercel to Helm7
- Removed `@vercel/analytics` (and its `<Analytics />` mount) and the `deploy` script that
  ran the `vercel` CLI. Analytics is now off until `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set.
- Sentry `environment` now comes from `NODE_ENV` only (the `VERCEL_ENV` variables are never set
  on Helm7, so every production error would have been reported as "development").
- Checkout redirect fallback is `SITE.url`; the `slopeify.vercel.app` URL is gone.
- `/privacy` no longer says the site uses Vercel Web Analytics.
- New `test/no-vercel.test.mts` (part of `npm test`) keeps Vercel packages, scripts and
  `VERCEL_*` checks out.

## 2026-07-08

### Changed: full guides rewrite to skyscraper-length SEO posts
- Expanded all 24 posts in `lib/posts.ts` from ~200-word summaries to 1,800-2,500
  word in-depth guides: TL;DR key-takeaways box, a data table, an attributed
  expert quote, a cited statistic, 3-6 internal links and 2-5 authoritative
  external citations (ICC, NCMA/CMHA, ASCE, OSHA, USDA NRCS) per post, and a
  3-5 question FAQ section. All existing engineering figures (cost ranges,
  factors of safety, code sections, depths) were preserved verbatim; only
  supporting depth was added.
- `readMins` recalculated per post from the new word count.

### Added: renderer support for tables, FAQ schema, TL;DR, and a table of contents
- `app/blog/[slug]/page.tsx`: the body renderer now supports markdown pipe
  tables, `###` subheadings, and a "label line directly above a list" pattern
  (e.g. `**Drainage:**` followed by `- ` items with no blank line) that
  previously fell through to a raw paragraph.
- A `## Key takeaways` section now renders as a highlighted callout box.
- A `## FAQs` section renders as a native `<details>` accordion and emits an
  FAQPage JSON-LD graph (in addition to the existing Article and HowTo graphs).
- An auto-generated table of contents (anchor-linked to each `##` heading) is
  inserted after the intro on any post with 3+ sections.

## 2026-07-07

### Added: go-live readiness (legal + analytics)
- `/privacy` and `/terms` pages, written for what the site actually does (client-side
  calculator, affiliate/referral links, Stripe checkout, no accounts) rather than generic
  boilerplate. Linked from the footer and added to the sitemap.
- Vercel Web Analytics (`@vercel/analytics`) wired into the root layout so traffic is
  measurable once deployed (cookieless, no account setup beyond enabling it on the Vercel
  project).
- Audited the checkout flow: `app/api/checkout/route.ts` creates a Stripe session but has
  no webhook/fulfillment yet. Decision: keep the Pro report on its existing "launches
  shortly" graceful-degrade path until fulfillment (PDF generation + email delivery) is
  built, rather than risk an unfulfilled paid order.

## 2026-07-05

### Changed: rebrand to Slopeify
- Renamed the product from "RetainCalc HQ" to "Slopeify" across the site: header/footer
  wordmark, OG/Twitter share images, page copy, `lib/site.ts` (single source of truth
  for name/domain/description), metadata, and JSON-LD.
- Domain moved to `slopeify.com` (from `retaincalchq.com`); contact email updated to
  `hello@slopeify.com`; Vercel preview fallback updated to `slopeify.vercel.app`.
- `package.json` project name updated to `slopeify`; GitHub repo and local project
  directory renamed to match.
- Checkout route (`app/api/checkout/route.ts`) now imports the site URL/email from
  `SITE` instead of duplicating literals, so there's one place to update next time.

## 2026-07-04

### Added: lead-gen and referral layer (primary monetization)
- `lib/leadgen.ts`: env-gated materials affiliates (Home Depot / Amazon, tagged
  when an associate ID is set) plus contractor and engineer referral routing.
- Per-material "Buy" links on the cost takeoff, with an FTC affiliate disclosure.
- `components/FindAPro.tsx`: context-aware "hire a pro" block on every result
  (leads with an engineer when the wall needs a stamped design, a contractor
  otherwise).
- `/find-a-pro` landing: internal referral fallback and an SEO page targeting
  "retaining wall contractor / engineer near you", state-aware via `?state=`.
- Lead-gen CTAs added to state pages, guides and pricing.
- Tests: `test/leadgen.test.mts` covers search URLs, item mapping and CTA fallback.

### Changed: premium redesign, de-AI pass
- New warm design system in `globals.css`: warm paper neutrals (override of the
  cold slate scale), a deep pine brand (override of emerald), a clay accent for
  the high-intent pro CTA, tabular figures and a blueprint hero motif.
- New stacked-block logo mark (header, footer, favicon, OG/Twitter cards),
  replacing the generic "R" tile.
- Rewrote the hero, pricing, find-a-pro, 404 and index pages for a more
  deliberate, editorial feel.
- Removed em/en dashes and comma-splice AI tells across all user-facing copy.

### Fixed
- Canonical URLs: index pages (`/calculators`, `/states`, `/blog`, `/methodology`,
  `/pricing`) were inheriting the layout's `canonical: "/"`, pointing every page
  at the home page. Each now sets its own canonical.
- Calculator: "Copy share link" now confirms with "Link copied"; clearing a
  numeric field no longer jams it to 0 (shows empty while editing), and the URL
  encoder clamps transient NaN so a mid-edit field never writes a junk param.
- Pro checkout button recolored to the brand and dashes removed.

### SEO / GEO
- Organization + WebSite (with SearchAction) JSON-LD sitewide.
- Article schema enriched (dateModified, author URL, mainEntityOfPage) and HowTo
  schema emitted for step-by-step guides.
- `/find-a-pro` added to the sitemap; "Updated" dates shown on guides.

Generated Node analytics tests assert the empty error count without narrowing the mutable collection to `never[]`; storage-error checks remain unchanged.

2026-11-06: The shared GA bootstrap disables implicit page views before startup, so the explicit route tracker owns the initial and subsequent SPA page views. Product value and active-return events remain enabled.

Page-view deduplication uses the actual browser URL at emission, preventing a stale React snapshot from double-counting URL hydration. The four-case Node check runs as `pageview-startup.check.mjs`, independently of Vitest discovery.
