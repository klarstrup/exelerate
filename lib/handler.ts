import type { IncomingMessage, ServerResponse } from "node:http";
import { secondsUntilCopenhagenMidnight } from "./dates";
import { renderPage } from "./render";

// How long Vercel's CDN serves a rendered page before asking for a new one.
// After that it keeps serving the old page while a fresh one renders.
const FRESH_SECONDS = 12_000; // 200 minutes
const RETRY_SECONDS = 600; // when Songkick was unreachable, try again sooner
// How much longer an old page may still be served (while a fresh one renders in
// the background).
const STALE_OK_SECONDS = 43_200; // 12 hours

/** The Vercel Function behind "/". The build bundles it into .vercel/output. */
export default async function handler(
  _request: IncomingMessage,
  response: ServerResponse,
) {
  try {
    const { html, stale } = await renderPage();
    // Never serve a render past midnight in Copenhagen: it says which day is
    // "today" and how many days are left until the next show.
    const untilMidnight = secondsUntilCopenhagenMidnight();
    const fresh = Math.min(stale ? RETRY_SECONDS : FRESH_SECONDS, untilMidnight);
    const staleOk = Math.min(STALE_OK_SECONDS, untilMidnight - fresh);
    response.statusCode = 200;
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.setHeader(
      "Cache-Control",
      `public, max-age=0, s-maxage=${fresh}, stale-while-revalidate=${staleOk}`,
    );
    response.end(html);
  } catch (error) {
    console.error(error);
    response.statusCode = 500;
    response.setHeader("Content-Type", "text/plain; charset=utf-8");
    response.setHeader("Cache-Control", "no-store");
    response.end("Exelerate is having a moment. Try again shortly.");
  }
}
