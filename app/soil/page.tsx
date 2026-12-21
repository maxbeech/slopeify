import Link from "next/link";
import SoilLookup from "@/components/SoilLookup";
import { SITE, breadcrumbLd } from "@/lib/site";
import { POSTS } from "@/lib/posts";
import { SOIL_FAQS, SOIL_GUIDES } from "@/lib/soil-survey/hub";
import { BACKFILL_WINDOW_CM, FOUNDATION_WINDOW_CM, VISITOR_LIMIT } from "@/lib/soil-survey/defs";

// Static shell: the lookup runs in the browser against /api/soil, so the page itself can be cached for a week.
// A shared ?q= link renders this same page and runs the lookup client-side; its canonical stays /soil.
export const revalidate = 604800;

export const metadata = {
  title: "Soil Report by Address: USDA Soil Survey for Walls and Septic",
  description:
    "Type an address and read the USDA soil survey in plain English: soil type, USCS class, drainage, depth to rock and water, the septic rating with its reasons, and what it means for a retaining wall.",
  alternates: { canonical: "/soil" },
};

const cmIn = (cm: number) => Math.round(cm / 2.54 / 12);

export default function SoilHub() {
  const guides = SOIL_GUIDES.map((slug) => POSTS.find((p) => p.slug === slug)).filter((p): p is (typeof POSTS)[number] => !!p);
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: SOIL_FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  const appLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${SITE.name} soil report`,
    url: `${SITE.url}/soil`,
    applicationCategory: "Engineering",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    isBasedOn: "https://www.nrcs.usda.gov/resources/data-and-reports/soil-survey-geographic-database-ssurgo",
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd([{ name: "Home", path: "/" }, { name: "Soil report", path: "/soil" }])) }}
      />

      <section className="mx-auto max-w-4xl pt-2">
        <p className="text-sm font-medium text-emerald-800">Free, from the USDA soil survey</p>
        <h1 className="mt-2 text-3xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">What soil is under this address?</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          The soil type, how it drains, how deep the rock and water are, the septic rating with its reasons, and the soil class a retaining wall has to deal with. Then carry it straight into the wall calculator.
        </p>
        <div className="mt-8">
          <SoilLookup />
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-4xl border-t border-slate-200 pt-10">
        <h2 className="text-xl font-bold text-slate-900">What the report reads, and from where</h2>
        <div className="mt-4 max-w-3xl space-y-4 leading-relaxed text-slate-700">
          <p>
            Every value comes from the USDA NRCS soil survey (SSURGO), the same database behind{" "}
            <a href="https://websoilsurvey.nrcs.usda.gov" className="text-emerald-800 underline underline-offset-4" rel="noopener" target="_blank">
              Web Soil Survey
            </a>
            . We place your address with the Census Bureau geocoder, find the map unit at that exact point, and read its main soil, its layers and NRCS&apos;s own ratings. Where NRCS leaves a value blank, the report says &ldquo;not reported&rdquo;. It never fills in a number.
          </p>
          <p>
            For the wall, we take the most cautious Unified (USCS) class between {cmIn(FOUNDATION_WINDOW_CM[0]) || 1} and {cmIn(FOUNDATION_WINDOW_CM[1])} ft down for the soil under the base, and between the surface and {cmIn(BACKFILL_WINDOW_CM[1])} ft for the soil behind it, leaving out topsoil and leaf litter. Those classes match the IBC Table 1610.1 lateral loads and Table 1806.2 bearing values in the{" "}
            <Link href="/" className="text-emerald-800 underline underline-offset-4">
              calculator
            </Link>
            , and the full method is on the{" "}
            <Link href="/methodology" className="text-emerald-800 underline underline-offset-4">
              methodology page
            </Link>
            .
          </p>
          <p>
            For septic, we show NRCS&apos;s rating for septic tank absorption fields, the reasons it gives, and how fast water moves through the slowest layer in the top 5 ft. That tells you whether a lot is a likely candidate before you pay for a perc test. It does not replace one.
          </p>
        </div>
      </section>

      {guides.length > 0 && (
        <section className="mx-auto mt-14 max-w-4xl">
          <h2 className="text-xl font-bold text-slate-900">Soil and perc test guides</h2>
          <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
            {guides.map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} className="group flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <span className="font-semibold text-slate-900 group-hover:text-emerald-800">{p.title}</span>
                  <span className="shrink-0 text-sm text-slate-500">{p.readMins} min read</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto mt-14 max-w-4xl">
        <h2 className="text-xl font-bold text-slate-900">Questions</h2>
        <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
          {SOIL_FAQS.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-slate-800 marker:hidden">
                {f.q}
                <span className="shrink-0 text-slate-400 transition group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-xs text-slate-500">
          Free to use, no sign-up. Fair use is {VISITOR_LIMIT} lookups per 10 minutes, so the free public services we read stay fast for everyone. Developers: <a href="/api/soil/openapi.json" className="underline">API description</a>.
        </p>
      </section>
    </>
  );
}
