import snapshot from "./songkick-snapshot.json";

type ResultsPage<Results> = {
  resultsPage: {
    status: string;
    results: Partial<Results>;
    perPage?: number;
    page?: number;
    totalEntries?: number;
  };
};

/**
 * Every successful response of this process, keyed by request path. The
 * snapshot script (`bun run snapshot`) writes it to songkick-snapshot.json.
 */
export const responses = new Map<string, unknown>();

const savedResponses: Record<string, unknown> = snapshot;
const isBuild = process.env.NEXT_PHASE === "phase-production-build";
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Fetches a Songkick API path such as `events/123.json`.
 *
 * When Songkick is down, slow, or rejects the key:
 * - during `next build`, the response saved in songkick-snapshot.json is used
 *   (minus shows that have since passed), so a deploy still goes through;
 * - when the live page regenerates, this throws, and Next.js keeps serving the
 *   last good page, which is fresher than the snapshot.
 *
 * A 404 is an answer, not an outage: it resolves with empty results.
 */
export async function fetchSongkick<Results>(
  path: string,
): Promise<ResultsPage<Results>> {
  let failure: string;
  try {
    const url = new URL(path, "https://api.songkick.com/api/3.0/");
    url.searchParams.set("apikey", process.env.SONGKICK_APIKEY ?? "");
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (res.status === 404) {
      return { resultsPage: { status: "error", results: {} } };
    }
    const json = (await res.json()) as ResultsPage<Results> & {
      resultsPage?: { error?: { message?: string } };
    };
    if (res.ok && json.resultsPage?.status === "ok") {
      json.resultsPage.results ??= {};
      responses.set(path, json);
      return json;
    }
    failure = json.resultsPage?.error?.message ?? `HTTP ${res.status}`;
  } catch (error) {
    // Only the error's name: fetch errors can carry the URL, which has the key.
    failure = error instanceof Error ? error.name : "request failed";
  }

  const saved = savedResponses[path] as ResultsPage<Results> | undefined;
  if (isBuild && saved) {
    console.warn(`Songkick ${path}: ${failure}. Using the saved snapshot.`);
    const events = (saved.resultsPage.results as { event?: unknown }).event;
    if (path.includes("/calendar.json") && Array.isArray(events)) {
      const upcoming = events.filter(
        (event: { start: { date: string } }) => event.start.date >= today(),
      );
      return {
        resultsPage: { ...saved.resultsPage, results: { event: upcoming } as Results },
      };
    }
    return saved;
  }
  throw new Error(
    `Songkick ${path}: ${failure}` +
      (isBuild ? " (not in songkick-snapshot.json; run `bun run snapshot`)" : ""),
  );
}
