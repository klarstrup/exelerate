// Saves the Songkick responses the site needs to lib/songkick-snapshot.json, so
// a build can still succeed while Songkick is unreachable. Run it with
// `bun run snapshot` (it reads SONGKICK_APIKEY from .env.local) and commit the
// result, e.g. after adding a review with a songkickId or after playing a show.
import { writeFile } from "node:fs/promises";
import {
  getBandsWeHavePlayedWith,
  getEvent,
  getUpcomingEvents,
} from "../lib/actions";
import { testimonials } from "../lib/reviews";
import { responses } from "../lib/songkick-api";

const upcoming = await getUpcomingEvents(6777179);
await getBandsWeHavePlayedWith();
if (upcoming[0]) await getEvent(upcoming[0].id);
await Promise.all(
  testimonials.map(({ songkickId }) => songkickId && getEvent(songkickId)),
);

const sorted = Object.fromEntries(
  [...responses].toSorted(([a], [b]) => a.localeCompare(b)),
);
await writeFile(
  new URL("../lib/songkick-snapshot.json", import.meta.url),
  JSON.stringify(sorted) + "\n",
);
console.log(`Saved ${responses.size} Songkick responses.`);
