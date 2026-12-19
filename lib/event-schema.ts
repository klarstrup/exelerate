import type { Show } from "./shows";
import { BAND_NAME, siteUrl } from "./site";

// Songkick writes offsets as +0100; schema.org expects ISO 8601 with a colon (+01:00).
const isoDateTime = (value: string) =>
  value.replace(/([+-]\d{2})(\d{2})$/, "$1:$2");

const eventStatus = (status: string) =>
  status === "cancelled"
    ? "https://schema.org/EventCancelled"
    : status === "postponed"
      ? "https://schema.org/EventPostponed"
      : "https://schema.org/EventScheduled";

/** schema.org MusicEvent data so search engines can list the shows. */
export function musicEvent(show: Show) {
  const place = show.venue.id ? show.venue.name : null;
  return {
    "@context": "https://schema.org",
    "@type": "MusicEvent",
    name: `${BAND_NAME} at ${show.seriesName || place || show.city}`,
    url: show.uri,
    startDate: show.datetime ? isoDateTime(show.datetime) : show.date,
    ...(show.endDate && { endDate: show.endDate }),
    eventStatus: eventStatus(show.status),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    // The social preview card, public/opengraph-image.jpg.
    image: new URL("/opengraph-image.jpg", siteUrl).href,
    location: {
      "@type": "Place",
      name: place || show.city,
      ...(show.venue.website && { url: show.venue.website }),
      address: {
        "@type": "PostalAddress",
        ...(show.venue.street && { streetAddress: show.venue.street }),
        ...(show.venue.zip && { postalCode: show.venue.zip }),
        addressLocality: show.venue.city || show.city,
        ...(show.venue.country && { addressCountry: show.venue.country }),
      },
    },
    performer: [
      { "@type": "MusicGroup", name: BAND_NAME, url: siteUrl.href },
      ...show.performers
        .filter((p) => p.name !== BAND_NAME)
        .map((p) => ({ "@type": "MusicGroup", name: p.name, url: p.uri })),
    ],
    ...(show.ticketLink && {
      offers: { "@type": "Offer", url: show.ticketLink },
    }),
  };
}

/** Serialized for a <script type="application/ld+json">, safe against "</script>" in the data. */
export const jsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c");
