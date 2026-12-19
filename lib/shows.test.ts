import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { musicEvent } from "./event-schema";
import { showDates, statusLabel, toShow, venueLink } from "./shows";
import type { Songkick } from "./songkick";

const event = {
  id: 1,
  displayName: "Exelerate at Pumpehuset",
  uri: "https://www.songkick.com/concerts/1",
  status: "ok",
  start: { date: "2027-03-04", time: null, datetime: null },
  location: { city: "Copenhagen, Denmark", lat: 55.6, lng: 12.5 },
  venue: {
    id: 99,
    displayName: "Pumpehuset",
    uri: null,
    lat: 55.6,
    lng: 12.5,
    metroArea: {
      id: 1,
      displayName: "Copenhagen",
      uri: "",
      country: { displayName: "Denmark" },
    },
  },
  performance: [
    {
      id: 1,
      displayName: "Exelerate",
      billing: "headline",
      billingIndex: 1,
      artist: { id: 10, displayName: "Exelerate", uri: "https://sk/a/10" },
    },
    {
      id: 2,
      displayName: "Other Band (DK)",
      billing: "support",
      billingIndex: 2,
      artist: { id: 20, displayName: "Other Band", uri: "https://sk/a/20" },
    },
  ],
} as unknown as Songkick.Event;

const details = {
  ...event,
  start: {
    date: "2027-03-04",
    time: "20:00:00",
    datetime: "2027-03-04T20:00:00+0100",
  },
  venue: {
    ...event.venue,
    street: "Studiestræde 52",
    zip: "1554",
    website: "https://pumpehuset.dk",
    city: {
      id: 1,
      displayName: "Copenhagen",
      uri: "",
      country: { displayName: "Denmark" },
    },
  },
} as unknown as Songkick.EventDetails;

describe("toShow", () => {
  test("uses event details when they loaded", () => {
    const show = toShow(event, details, "https://tickets.example/1");
    expect(show.datetime).toBe("2027-03-04T20:00:00+0100");
    expect(show.venue).toMatchObject({
      name: "Pumpehuset",
      website: "https://pumpehuset.dk",
      street: "Studiestræde 52",
      city: "Copenhagen",
      country: "Denmark",
    });
    expect(show.ticketLink).toBe("https://tickets.example/1");
  });

  test("falls back to the calendar entry when details failed", () => {
    const show = toShow(event, null, null);
    expect(show.date).toBe("2027-03-04");
    expect(show.datetime).toBeNull();
    expect(show.venue.city).toBe("Copenhagen");
    expect(show.venue.website).toBeUndefined();
    expect(show.performers).toHaveLength(2);
  });
});

describe("venueLink", () => {
  test("prefers the venue's website", () => {
    expect(venueLink(toShow(event, details, null))).toBe(
      "https://pumpehuset.dk",
    );
  });

  test("encodes the Maps search", () => {
    const show = toShow(event, null, null);
    show.venue.name = "Rock & Roll #1";
    expect(venueLink(show)).toBe(
      "https://www.google.com/maps/search/?api=1&query=Rock%20%26%20Roll%20%231%2C%20Copenhagen",
    );
  });
});

describe("musicEvent", () => {
  test("describes the show for search engines", () => {
    const data = musicEvent(
      toShow(event, details, "https://tickets.example/1"),
    );
    expect(data).toMatchObject({
      "@type": "MusicEvent",
      name: "Exelerate at Pumpehuset",
      startDate: "2027-03-04T20:00:00+01:00",
      eventStatus: "https://schema.org/EventScheduled",
      location: {
        name: "Pumpehuset",
        address: {
          streetAddress: "Studiestræde 52",
          postalCode: "1554",
          addressLocality: "Copenhagen",
          addressCountry: "Denmark",
        },
      },
      offers: { "@type": "Offer", url: "https://tickets.example/1" },
    });
    expect(data.performer.map((p) => p.name)).toEqual([
      "Exelerate",
      "Other Band (DK)",
    ]);
  });

  test("uses the plain date without a start time and omits offers without tickets", () => {
    const data = musicEvent(toShow(event, null, null));
    expect(data.startDate).toBe("2027-03-04");
    expect(data).not.toHaveProperty("offers");
  });

  test("points its image at a file the site actually serves", () => {
    const { pathname } = new URL(musicEvent(toShow(event, null, null)).image);
    // Files in public/ are served from the site root.
    expect(existsSync(`public${pathname}`)).toBe(true);
  });

  test("marks cancelled shows", () => {
    const show = { ...toShow(event, null, null), status: "cancelled" };
    expect(musicEvent(show).eventStatus).toBe(
      "https://schema.org/EventCancelled",
    );
  });
});

describe("statusLabel", () => {
  const show = (status: `${Songkick.Status}`) =>
    toShow({ ...event, status: status as Songkick.Status }, null, null);
  test("is null for a show that is on", () => {
    expect(statusLabel(show("ok"))).toBeNull();
  });
  test("names cancelled and postponed shows", () => {
    expect(statusLabel(show("cancelled"))).toBe("cancelled");
    expect(statusLabel(show("postponed"))).toBe("postponed");
  });
});

describe("showDates", () => {
  const on = (date: string, endDate: string | null = null) => ({
    ...toShow(event, null, null),
    date,
    endDate,
  });
  test("writes a single day the Danish way", () => {
    expect(showDates(on("2027-03-04"))).toEqual(["4.3.2027"]);
  });
  test("shortens a span within a month", () => {
    expect(showDates(on("2027-03-04", "2027-03-06"))).toEqual([
      "4.–",
      "6.3.2027",
    ]);
  });
  test("keeps the month across months, and the year across years", () => {
    expect(showDates(on("2027-03-30", "2027-04-02"))).toEqual([
      "30.3.–",
      "2.4.2027",
    ]);
    expect(showDates(on("2027-12-30", "2028-01-02"))).toEqual([
      "30.12.2027–",
      "2.1.2028",
    ]);
  });
});

describe("toShow end date", () => {
  test("keeps a festival's last day", () => {
    const festival = {
      ...event,
      end: { date: "2027-03-06", time: null, datetime: null },
    };
    expect(toShow(festival, null, null).endDate).toBe("2027-03-06");
    expect(musicEvent(toShow(festival, null, null)).endDate).toBe("2027-03-06");
  });
  test("has none for a one-day show, even if Songkick repeats the start", () => {
    const oneDay = {
      ...event,
      end: { date: "2027-03-04", time: null, datetime: null },
    };
    expect(toShow(oneDay, null, null).endDate).toBeNull();
    expect(musicEvent(toShow(event, null, null))).not.toHaveProperty("endDate");
  });
});
