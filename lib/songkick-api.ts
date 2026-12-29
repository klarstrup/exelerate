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
 * snapshot script (`bun run snapshot`, also run by the build) writes it to
 * songkick-snapshot.json.
 */
export const responses = new Map<string, unknown>();

/** How many requests Songkick did not answer (most are then answered from the snapshot). */
export let snapshotFallbacks = 0;

export const profilePictureUrl = (artistId: number) =>
  `https://images.sk-static.com/images/media/profile_images/artists/${artistId}/huge_avatar`;

// For an artist without a picture Songkick serves a blank, fully transparent
// PNG of exactly this many bytes (real pictures are thousands of bytes).
const BLANK_PICTURE_BYTES = 135;

// Songkick normally answers in a fraction of a second. When it hangs instead, a visitor
// waits this long (once for the show list, once more for the details) before the saved
// snapshot takes over.
const TIMEOUT_MS = 5000;

const savedResponses: Record<string, unknown> = snapshot;
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Whether an artist has a profile picture on Songkick, found by asking for the
 * size of the image. If the image server cannot be asked, the answer saved in
 * the snapshot is used (no picture for an artist that is not in it).
 */
export async function hasProfilePicture(artistId: number) {
  const key = `pictures/${artistId}`;
  try {
    const response = await fetch(profilePictureUrl(artistId), {
      method: "HEAD",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const bytes = Number(response.headers.get("content-length"));
    if (!response.ok || !bytes) throw new Error(`HTTP ${response.status}`);
    const hasPicture = bytes !== BLANK_PICTURE_BYTES;
    responses.set(key, hasPicture);
    return hasPicture;
  } catch (error) {
    const reason = error instanceof Error ? error.name : "error";
    snapshotFallbacks++;
    console.warn(`Songkick ${key}: ${reason}. Using the saved snapshot.`);
    return savedResponses[key] === true;
  }
}

/**
 * Fetches a Songkick API path such as `events/123.json`.
 *
 * When Songkick is down, slow, or rejects the key, the response saved in
 * songkick-snapshot.json is used instead (minus shows that have since passed),
 * so the page still renders. The build refreshes the snapshot, so it is as
 * fresh as the last deploy. A path that is not in the snapshot throws.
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
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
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
  if (!saved) {
    // Counted too, so the page is retried soon instead of cached for hours.
    snapshotFallbacks++;
    throw new Error(`Songkick ${path}: ${failure} (and not in the snapshot)`);
  }
  snapshotFallbacks++;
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
