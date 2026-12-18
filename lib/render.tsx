import { renderToStaticMarkup } from "react-dom/server";
import { Document, backgroundCount } from "./document";
import { Home, loadPageData } from "./page";
import { snapshotFallbacks } from "./songkick-api";

/**
 * Renders the whole page to an HTML string. `stale` is true when Songkick could
 * not be reached and the saved snapshot was used for some of the data.
 */
export async function renderPage() {
  const fallbacksBefore = snapshotFallbacks;
  const data = await loadPageData();
  const html =
    "<!DOCTYPE html>" +
    renderToStaticMarkup(
      // A different background on each render (the result is cached for hours).
      <Document backgroundIndex={Math.floor(Math.random() * backgroundCount)}>
        <Home {...data} />
      </Document>,
    );

  return { html, stale: snapshotFallbacks > fallbacksBefore };
}
