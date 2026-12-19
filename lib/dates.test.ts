import { describe, expect, test } from "bun:test";
import { secondsUntilCopenhagenMidnight, todayInCopenhagen } from "./dates";

describe("todayInCopenhagen", () => {
  test("is already tomorrow in Copenhagen late in the UTC evening", () => {
    expect(todayInCopenhagen(new Date("2027-03-04T22:30:00Z"))).toBe(
      "2027-03-04",
    );
    expect(todayInCopenhagen(new Date("2027-03-04T23:30:00Z"))).toBe(
      "2027-03-05",
    );
  });
});

describe("secondsUntilCopenhagenMidnight", () => {
  const hours = (h: number) => h * 3600;

  test("counts to midnight on an ordinary winter and summer day", () => {
    // 12:00 in Copenhagen
    expect(
      secondsUntilCopenhagenMidnight(new Date("2027-01-15T11:00:00Z")),
    ).toBe(hours(12));
    expect(
      secondsUntilCopenhagenMidnight(new Date("2027-07-15T10:00:00Z")),
    ).toBe(hours(12));
  });

  test("lands on midnight the evening before the clocks change", () => {
    // 23:30 on Saturday 27 March 2027; the change comes after midnight.
    expect(
      secondsUntilCopenhagenMidnight(new Date("2027-03-27T22:30:00Z")),
    ).toBe(1800);
  });

  test("allows for the 23-hour day when the clocks go forward", () => {
    // 00:30 on Sunday 28 March 2027 (CET); 02:00 jumps to 03:00, so midnight is 22.5 h away.
    expect(
      secondsUntilCopenhagenMidnight(new Date("2027-03-27T23:30:00Z")),
    ).toBe(hours(22.5));
  });

  test("allows for the 25-hour day when the clocks go back", () => {
    // 00:30 on Sunday 31 October 2027 (CEST); 03:00 falls back to 02:00, so midnight is 24.5 h away.
    expect(
      secondsUntilCopenhagenMidnight(new Date("2027-10-30T22:30:00Z")),
    ).toBe(hours(24.5));
  });
});
