// Checks that the review links still work: `bun run links`.
// Review sites disappear over time. For a link reported as gone, add
// `originalGone: true` to the review in lib/reviews.ts so the card links to the
// archived copy instead (after checking that archiveUrl really shows the review).
import { testimonials } from "../lib/reviews";

const browser =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** "ok", "gone: <why>", or "unknown: <why>" when the site refuses automated checks. */
async function check(url: string) {
  try {
    const response = await fetch(url, {
      headers: { "user-agent": browser, accept: "text/html,*/*" },
      signal: AbortSignal.timeout(30_000),
    });
    await response.body?.cancel();
    if (host(response.url) !== host(url)) {
      return `gone: now redirects to ${response.url}`;
    }
    if (response.status === 404 || response.status === 410) {
      return `gone: HTTP ${response.status}`;
    }
    // The site now sits behind a password prompt (bot blockers answer 403, not 401).
    if (response.status === 401 && response.headers.has("www-authenticate")) {
      return "gone: now asks visitors for a password";
    }
    return response.ok ? "ok" : `unknown: HTTP ${response.status}`;
  } catch (error) {
    const cause = error instanceof Error ? (error.cause as { code?: string })?.code : "";
    const reason = cause || (error instanceof Error ? error.name : "failed");
    // No such domain, or nothing answering there.
    return /ENOTFOUND|ConnectionRefused|ECONNREFUSED/.test(String(reason))
      ? `gone: ${reason}`
      : `unknown: ${reason}`;
  }
}

const results = await Promise.all(
  [...testimonials].map(async (review) => {
    const archived = "originalGone" in review;
    const url = archived ? review.archiveUrl : review.url;
    return { source: review.source, url, archived, result: await check(url) };
  }),
);

const gone = results.filter(({ result }) => result.startsWith("gone"));
const unknown = results.filter(({ result }) => result.startsWith("unknown"));
for (const { source, url, result, archived } of gone) {
  console.log(`GONE     ${source}${archived ? " (archived copy)" : ""}: ${result}\n         ${url}`);
}
for (const { source, url, result } of unknown) {
  console.log(`UNKNOWN  ${source}: ${result.slice(9)} (open it by hand to be sure)\n         ${url}`);
}
console.log(
  `${results.length} review links: ${results.length - gone.length - unknown.length} ok, ${gone.length} gone, ${unknown.length} could not be checked automatically.`,
);
