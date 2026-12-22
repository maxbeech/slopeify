import { SITE } from "@/lib/site";

export const metadata = {
  title: "Privacy Policy",
  description: `How ${SITE.name} collects, uses and protects information. The calculator runs entirely in your browser; we do not require an account.`,
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <article className="max-w-none">
      <h1 className="text-3xl font-extrabold text-slate-900">Privacy policy</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated December 22, 2026.</p>

      <p className="mt-6 text-slate-600">
        {SITE.name} ({SITE.domain}) is built so that using the calculator does not require handing over
        personal information. This page explains exactly what we collect, when, and why.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">The calculator itself</h2>
      <p className="mt-2 text-slate-600">
        The wall designer runs entirely in your browser. The numbers you enter (height, soil type,
        surcharge, and so on) are not sent to our servers to do the calculation. There is no account, no
        login and no database record of your project. If you use &quot;Copy share link,&quot; your inputs are
        written into the link itself. Anyone who opens it sends those inputs as part of the page address,
        to us and to analytics.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">Soil report lookups</h2>
      <p className="mt-2 text-slate-600">
        When you look up an address on the soil report, our server sends it to the U.S. Census Bureau
        geocoder to find its coordinates, then sends those coordinates to the USDA NRCS Soil Data Access
        service. Both are public U.S. government services. We keep the answer in memory for up to a day so a
        repeat lookup is fast, and we do not store it in a database or tie it to you. The address stays in
        your browser&apos;s address bar so you can reload the report; it is removed from any page-view data
        before analytics sees it, and it is not put in the calculator link you can share.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">Analytics</h2>
      <p className="mt-2 text-slate-600">
        We use Google Analytics to see which pages and tools people use. It records page visits and a few
        actions, such as using the calculator (with the wall type and state), running a soil lookup (with
        the state and result type), following a pro referral or going through checkout. A purchase is
        identified only by a one-way code. Addresses and coordinates you look up are stripped out before
        anything is sent. Google handles this data under its{" "}
        <a className="underline" href="https://policies.google.com/privacy">privacy policy</a>, and you can
        block it with Google&apos;s{" "}
        <a className="underline" href="https://tools.google.com/dlpage/gaoptout">opt-out add-on</a>.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">Error reports and feedback</h2>
      <p className="mt-2 text-slate-600">
        When something breaks, or when you use &quot;Send feedback&quot;, a report goes to Sentry, our error
        monitoring service. It holds technical details such as the error, the page and your browser type,
        plus anything you choose to write or attach. We also sample how long some page loads take.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">Affiliate and referral links</h2>
      <p className="mt-2 text-slate-600">
        Materials takeoff lines link out to retailers (Home Depot, Amazon) and, where configured, the
        &quot;find a pro&quot; CTAs link to a contractor or engineer matching partner. Some of these are
        affiliate or referral links: if you buy through one or submit a match request, we may earn a
        commission at no extra cost to you. Once you click through, that retailer or partner&apos;s own
        privacy policy governs the data they collect, not ours. We only pass along the minimal job
        context needed for the match (for example, your state and wall height), never your name, address
        or contact details, unless you choose to share those directly with them.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">Email</h2>
      <p className="mt-2 text-slate-600">
        If you email {SITE.contactEmail} (for example, to ask about the Pro report or to get matched with
        a pro before the matching network covers your region), we use your message and reply address only
        to respond to you or make that introduction. We do not add you to a mailing list from a support
        email.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">Payments</h2>
      <p className="mt-2 text-slate-600">
        The Pro design report is purchased through Stripe&apos;s hosted checkout. We never see or store
        your card number; Stripe processes the payment under its own privacy policy and PCI compliance
        obligations. We receive confirmation that a purchase happened and the report is delivered to the
        email you provide at checkout. The wall details you entered are saved on your Stripe checkout
        record, which is how we rebuild your report, and the report is emailed through our email
        provider, which keeps a copy of the sent message.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">Cookies</h2>
      <p className="mt-2 text-slate-600">
        Google Analytics sets cookies (names beginning <code>_ga</code>) to tell one visit from another, and
        we keep a small note in your browser&apos;s storage to count return visits. We run no ads. Sites you
        reach through our links (retailers, payment processor, matching partners) may set their own cookies,
        governed by their policies.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">Your choices</h2>
      <p className="mt-2 text-slate-600">
        Because we hold no account and no project database, there is nothing to export or delete on our
        end beyond email correspondence. To have an email exchange removed, contact us at{" "}
        {SITE.contactEmail}.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">Changes</h2>
      <p className="mt-2 text-slate-600">
        If this policy changes in a material way, we will update the date at the top of this page.
      </p>

      <h2 className="mt-8 text-xl font-bold text-slate-900">Contact</h2>
      <p className="mt-2 text-slate-600">
        Questions about this policy: {SITE.contactEmail}.
      </p>
    </article>
  );
}
