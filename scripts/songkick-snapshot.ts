// Saves the Songkick responses the site needs to lib/songkick-snapshot.json, the
// fallback used when Songkick is unreachable. The build runs it on every deploy;
// run it yourself with `bun run snapshot` (it reads SONGKICK_APIKEY from
// .env.local) and commit the result to update the copy in the repo.
import { writeFile } from "node:fs/promises";
import {
  getBandsWeHavePlayedWith,
  getEvent,
  getUpcomingEvents,
} from "../lib/actions";
import { testimonials } from "../lib/reviews";
import { responses, snapshotFallbacks } from "../lib/songkick-api";

const upcoming = await getUpcomingEvents(6777179);
await getBandsWeHavePlayedWith();
if (upcoming[0]) await getEvent(upcoming[0].id);
await Promise.all(
  testimonials.map(({ songkickId }) => songkickId && getEvent(songkickId)),
);

if (snapshotFallbacks > 0) {
  console.error("Songkick was unreachable; the snapshot was not updated.");
  process.exit(1);
}

const sorted = Object.fromEntries(
  [...responses].toSorted(([a], [b]) => a.localeCompare(b)),
);
await writeFile(
  new URL("../lib/songkick-snapshot.json", import.meta.url),
  JSON.stringify(sorted) + "\n",
);
console.log(`Saved ${responses.size} Songkick responses.`);
