import { describe, expect, test } from "bun:test";
import { findTicketLink } from "./ticket-link";

describe("findTicketLink", () => {
  test("reads the ticket button's data-ticket-path", () => {
    expect(
      findTicketLink(
        '<a class="buy" data-ticket-path="/tickets/34476440?">Buy</a>',
      ),
    ).toBe("https://www.songkick.com/tickets/34476440?");
  });

  test("decodes HTML entities in the attribute", () => {
    expect(
      findTicketLink('<a data-ticket-path="/tickets/1?a=1&amp;b=2">Buy</a>'),
    ).toBe("https://www.songkick.com/tickets/1?a=1&b=2");
  });

  test("accepts an absolute https vendor URL", () => {
    expect(
      findTicketLink('<a data-ticket-path="https://billetto.dk/e/123">Buy</a>'),
    ).toBe("https://billetto.dk/e/123");
  });

  test("skips attribute values that are not ticket links", () => {
    expect(
      findTicketLink(
        '<a data-ticket-path="/concerts/1">x</a><a data-ticket-path="javascript:alert(1)">y</a>',
      ),
    ).toBeNull();
  });

  test("falls back to a bare /tickets/ path when the attribute is gone", () => {
    expect(findTicketLink('<a href="/tickets/42?">Buy</a>')).toBe(
      "https://www.songkick.com/tickets/42?",
    );
  });

  test("returns null when the page has no ticket link", () => {
    expect(findTicketLink("<html><body>No tickets</body></html>")).toBeNull();
  });
});
