import { BAND_NAME, SONGKICK_ARTIST_ID } from "./site";
import { getEvent, getUpcomingEvents } from "./actions";
import type { Songkick } from "./songkick";
import { getTicketLink } from "./ticket-link";

export interface Show {
  id: number;
  uri: string;
  date: string; // the show's local calendar date, YYYY-MM-DD
  endDate: string | null; // last day of a multi-day event (festivals), YYYY-MM-DD
  time: string | null;
  datetime: string | null;
  status: string;
  seriesName?: string;
  city: string;
  venue: {
    id: number | null;
    name: string;
    website?: string;
    street?: string;
    zip?: string;
    city?: string;
    country?: string;
  };
  performers: { id: number; name: string; uri: string }[];
  ticketLink: string | null;
}

/** Combines a calendar entry with its event details; works without details too. */
export function toShow(
  event: Songkick.Event,
  details: Songkick.EventDetails | null | undefined,
  ticketLink: string | null,
): Show {
  const base = details ?? event;
  const venue = details?.venue;
  const endDate = (details?.end ?? event.end)?.date;
  return {
    id: event.id,
    uri: base.uri,
    date: base.start.date,
    endDate: endDate && endDate !== base.start.date ? endDate : null,
    time: base.start.time || null,
    datetime: base.start.datetime || null,
    status: base.status,
    seriesName: base.series?.displayName || undefined,
    city: base.location.city,
    venue: {
      id: event.venue.id,
      name: event.venue.displayName,
      website: venue?.website || undefined,
      street: venue?.street || undefined,
      zip: venue?.zip || undefined,
      city: venue?.city?.displayName || event.venue.metroArea?.displayName,
      country:
        venue?.city?.country?.displayName ||
        event.venue.metroArea?.country?.displayName,
    },
    performers: base.performance.map((p) => ({
      id: p.artist.id,
      name: p.displayName,
      uri: p.artist.uri,
    })),
    ticketLink,
  };
}

/**
 * Upcoming shows. Songkick outages are covered by the saved snapshot (see
 * songkick-api.ts); a show whose details cannot be had at all is still listed.
 */
export async function getUpcomingShows(): Promise<Show[]> {
  const events = await getUpcomingEvents(SONGKICK_ARTIST_ID);
  return Promise.all(
    events.map(async (event) => {
      const [details, ticketLink] = await Promise.all([
        getEvent(event.id).catch((error: unknown) => {
          console.warn((error as Error).message);
          return null;
        }),
        getTicketLink(event.uri),
      ]);
      return toShow(event, details, ticketLink);
    }),
  );
}

/** The venue's own site, or a Google Maps search for it. */
export const venueLink = (show: Show) =>
  show.venue.website ||
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [show.venue.id ? show.venue.name : null, show.venue.city ?? show.city]
      .filter(Boolean)
      .join(", "),
  )}`;

/** Why a show is not going ahead as listed ("cancelled" or "postponed"), or null if it is. */
export const statusLabel = (show: Show): "cancelled" | "postponed" | null =>
  show.status === "cancelled" || show.status === "postponed"
    ? show.status
    : null;

/**
 * The show's date the Danish way (4.3.2027), or its span for a multi-day event, shortened
 * where months or years repeat (4.–6.3.2027, 30.3.–2.4.2027, 30.12.2027–2.1.2028). Returned
 * as the part up to the dash and the part after it, so the span can wrap between them.
 */
export function showDates(show: Show): [string] | [string, string] {
  const [y1, m1, d1] = show.date.split("-").map(Number);
  if (!show.endDate) return [`${d1}.${m1}.${y1}`];
  const [y2, m2, d2] = show.endDate.split("-").map(Number);
  const from =
    y1 !== y2 ? `${d1}.${m1}.${y1}` : m1 !== m2 ? `${d1}.${m1}.` : `${d1}.`;
  return [`${from}–`, `${d2}.${m2}.${y2}`];
}

export const otherPerformers = (show: Show) =>
  show.performers.filter((p) => p.name !== BAND_NAME);
