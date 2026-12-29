import { renderToStaticMarkup } from "react-dom/server";
import { Document, backgroundCount } from "./document";
import { Home, loadPageData } from "./page";
import { snapshotFallbacks } from "./songkick-api";

// Songkick's answers are kept in this process for a few minutes. The CDN stores one page
// per address, so every link from Facebook (/?fbclid=...) is rendered again; when many
// arrive at once they now share one round of Songkick requests instead of making about a
// hundred each. Answers that leaned on the saved snapshot are kept only briefly.
const KEEP_MS = 5 * 60_000;
const KEEP_STALE_MS = 60_000;

type Loaded = { data: Awaited<ReturnType<typeof loadPageData>>; stale: boolean };
type Kept = { until: number; loaded: Promise<Loaded> };
let kept: Kept | undefined;

/**
 * The page's data, asked of Songkick at most once per KEEP_MS. `stale` is true when
 * Songkick could not be reached and the saved snapshot was used for some of the data.
 */
function loadKept(): Promise<Loaded> {
  if (kept && Date.now() < kept.until) return kept.loaded;

  const fallbacksBefore = snapshotFallbacks;
  // Requests that arrive while this one is still loading wait for the same answer.
  const entry: Kept = {
    until: Date.now() + KEEP_MS,
    loaded: loadPageData().then(
      (data) => {
        const stale = snapshotFallbacks > fallbacksBefore;
        if (stale) entry.until = Date.now() + KEEP_STALE_MS;
        return { data, stale };
      },
      (error: unknown) => {
        // A failed load is not kept: the next request asks again.
        if (kept === entry) kept = undefined;
        throw error;
      },
    ),
  };
  kept = entry;
  return entry.loaded;
}

/**
 * Renders the whole page to an HTML string. `stale` is true when Songkick could
 * not be reached and the saved snapshot was used for some of the data.
 */
export async function renderPage() {
  const { data, stale } = await loadKept();
  const html =
    "<!DOCTYPE html>" +
    renderToStaticMarkup(
      // A different background on each render (the result is cached for hours).
      <Document backgroundIndex={Math.floor(Math.random() * backgroundCount)}>
        <Home {...data} />
      </Document>,
    );

  return { html, stale };
}
