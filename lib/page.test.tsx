// What the page says about the next show in each situation. Needs a build first (the page
// imports the build's asset list); `bun run ci` runs them in that order.
import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { todayInCopenhagen } from "./dates";
import { Home } from "./page";
import type { Show } from "./shows";

/** The date this many days from today, YYYY-MM-DD. */
const day = (offset: number) =>
  todayInCopenhagen(new Date(Date.now() + offset * 86_400_000));

const show = (changes: Partial<Show> = {}): Show => ({
  id: 1,
  uri: "https://www.songkick.com/concerts/1",
  date: day(32),
  endDate: null,
  time: "20:00:00",
  datetime: null,
  status: "ok",
  city: "Copenhagen, Denmark",
  venue: { id: 9, name: "Rust", city: "Copenhagen", country: "Denmark" },
  performers: [
    { id: 6777179, name: "Exelerate", uri: "https://www.songkick.com/artists/6777179" },
    { id: 2, name: "Wasted (DK)", uri: "https://www.songkick.com/artists/2" },
  ],
  ticketLink: "https://www.songkick.com/tickets/1",
  ...changes,
});

const render = (shows: Show[]) =>
  renderToStaticMarkup(
    <Home shows={shows} concerts={new Map()} bandsWeHavePlayedWith={[]} />,
  );

/** The next-show block as plain text (line breaks as " / "), or null if there is none. */
const nextShowText = (shows: Show[]) =>
  render(shows)
    .match(/<div class="nextGig[^>]*>([\s\S]*?)<\/div>/)?.[1]
    .replaceAll(/<br\/?>/g, " / ")
    .replaceAll(/<[^>]+>/g, "")
    .replaceAll(/\s+/g, " ")
    .trim() ?? null;

test("with no shows there is no next-show block, and the page still renders", () => {
  const html = render([]);
  expect(html).not.toContain("Next show");
  expect(html).toContain("booking@exelerate.dk");
  expect(html.match(/application\/ld\+json/g)).toHaveLength(1); // the band, no events
});

test("an upcoming show is counted down in days", () => {
  expect(nextShowText([show()])).toBe(
    "Next show is in 32 days at Rust with Wasted / Get tickets",
  );
  expect(nextShowText([show({ date: day(1) })])).toStartWith(
    "Next show is in 1 day at Rust",
  );
});

test("a show on this date is today", () => {
  expect(nextShowText([show({ date: day(0) })])).toStartWith(
    "Next show is today at Rust",
  );
});

test("a show that is over is not announced, even if Songkick still lists it", () => {
  expect(nextShowText([show({ date: day(-1) })])).toBeNull();
  expect(
    nextShowText([
      show({ date: day(-1) }),
      show({ id: 2, date: day(10), venue: { id: 8, name: "Pumpehuset" } }),
    ]),
  ).toBe("Next show is in 10 days at Pumpehuset with Wasted / Get tickets");
});

test("a festival counts as today until its last day", () => {
  const festival = { seriesName: "Copenhell 2027", date: day(-1) };
  expect(nextShowText([show({ ...festival, endDate: day(1) })])).toStartWith(
    "Next show is today at Copenhell 2027",
  );
  expect(nextShowText([show({ ...festival, endDate: day(-1) })])).toBeNull();
});

test("a cancelled show is skipped, but search engines are still told about it", () => {
  const cancelled = show({ status: "cancelled" });
  expect(nextShowText([cancelled])).toBeNull();
  expect(render([cancelled])).toContain("https://schema.org/EventCancelled");
  expect(nextShowText([cancelled, show({ id: 2, date: day(40) })])).toStartWith(
    "Next show is in 40 days at Rust",
  );
});

test("further shows are counted", () => {
  const three = [show(), show({ id: 2, date: day(40) }), show({ id: 3, date: day(50) })];
  expect(nextShowText(three)).toEndWith("+2 future shows");
  expect(nextShowText(three.slice(0, 2))).toEndWith("+1 future show");
  expect(nextShowText(three.slice(0, 1))).not.toContain("future");
});

test("without a known venue the city is named, and missing extras are left out", () => {
  expect(
    nextShowText([
      show({ venue: { id: null, name: "Unknown venue" }, performers: [], ticketLink: null }),
    ]),
  ).toBe("Next show is in 32 days at Copenhagen, Denmark");
});
