// Verifies the calculator call-to-action on guides: it renders a link to the calculator
// home with its copy, and the guide template places it once after the intro (before the
// table of contents, so readers who start the guide see it) and once at the end.
// Failures print the input, the expected value and the stack trace.
import { readFileSync } from "node:fs";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// tsx may expose a CJS component's default export wrapped; unwrap either shape.
const unwrap = <T,>(m: unknown): T => ((m as { default?: unknown }).default ?? m) as T;
const DesignWallCta = unwrap<(p: { className?: string }) => ReactElement>(
  await import("../components/DesignWallCta.tsx"),
);

let pass = 0, fail = 0;

function check(name: string, fn: () => void) {
  try {
    fn();
    pass++;
    console.log(`ok   ${name}`);
  } catch (err) {
    fail++;
    console.error(`FAIL ${name}`);
    console.error(err instanceof Error ? err.stack : err);
  }
}

function expectEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

const markup = renderToStaticMarkup(createElement(DesignWallCta, {}));

check("CTA links to the calculator home", () => {
  expectEqual(/<a[^>]*href="\/"[^>]*>Open the calculator<\/a>/.test(markup), true, "calculator link in markup");
});

check("CTA links to find-a-pro", () => {
  expectEqual(/href="\/find-a-pro"[^>]*>Find a local pro</.test(markup), true, "find-a-pro link in markup");
});

check("CTA carries the default margin when none is given", () => {
  expectEqual(markup.startsWith('<div class="mt-8 '), true, "default className prefix");
});

check("CTA honours a supplied margin class", () => {
  const top = renderToStaticMarkup(createElement(DesignWallCta, { className: "mt-6" }));
  expectEqual(top.startsWith('<div class="mt-6 '), true, "supplied className prefix");
});

const pageSource = readFileSync(new URL("../app/blog/[slug]/page.tsx", import.meta.url), "utf8");

check("guide template imports the shared CTA", () => {
  expectEqual(pageSource.includes('import DesignWallCta from "@/components/DesignWallCta";'), true, "import line");
});

check("guide template places the CTA after the intro and before the table of contents", () => {
  const intro = pageSource.indexOf('renderBlocks(intro, "intro")');
  const cta = pageSource.indexOf('<DesignWallCta className="mt-6" />');
  const toc = pageSource.indexOf("<Toc sections={sections} />");
  if (intro < 0 || cta < 0 || toc < 0) {
    throw new Error(`markers not found: intro=${intro} cta=${cta} toc=${toc}`);
  }
  expectEqual(intro < cta && cta < toc, true, "order intro < CTA < Toc");
});

check("guide template keeps one CTA at the end of the article", () => {
  const count = pageSource.split("<DesignWallCta />").length - 1;
  expectEqual(count, 1, "end-of-article DesignWallCta count");
});

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
