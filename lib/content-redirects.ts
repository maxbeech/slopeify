// Permanent (301) redirects for retired content pages. Kept as data so the
// content lifecycle test can check that every destination still exists; wired
// into next.config.ts through redirects().
export interface ContentRedirect {
  source: string;
  destination: string;
}

export const CONTENT_REDIRECTS: ContentRedirect[] = [
  // Guide merged into the blocks calculator on 2026-12-09. Its face-area method
  // now sits under "How the count works" on that calculator page.
  {
    source: "/blog/how-many-retaining-wall-blocks",
    destination: "/calculators/retaining-wall-blocks-calculator",
  },
];
