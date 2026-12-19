// Show dates are local calendar dates (YYYY-MM-DD), so days are judged in Copenhagen.
const ZONE = "Europe/Copenhagen";

/** Today's date in Copenhagen, YYYY-MM-DD. */
export const todayInCopenhagen = (now = new Date()) =>
  now.toLocaleDateString("sv-SE", { timeZone: ZONE });

const offsetFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: ZONE,
  timeZoneName: "longOffset",
});
/** Copenhagen's offset from UTC at an instant, in milliseconds (+1 h in winter, +2 h in summer). */
const offsetAt = (instant: number) => {
  const name = offsetFormat
    .formatToParts(instant)
    .find((part) => part.type === "timeZoneName")!.value; // "GMT+01:00"
  const [, sign, hours, minutes] = name.match(/([+-])(\d\d):(\d\d)/) ?? [];
  if (!sign) return 0;
  return (
    (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(minutes)) * 60_000
  );
};

/**
 * Seconds until the next midnight in Copenhagen, when "today" moves on. Exact on the days the
 * clocks change too (23 or 25 hours long), when counting wall-clock hours would be an hour off.
 */
export function secondsUntilCopenhagenMidnight(now = new Date()) {
  const [y, m, d] = todayInCopenhagen(now).split("-").map(Number);
  const wallMidnight = Date.UTC(y, m - 1, d + 1); // next midnight as if Copenhagen were UTC
  // Shift by the offset in force then; checking it again at the shifted instant settles it.
  let midnight = wallMidnight - offsetAt(wallMidnight);
  midnight = wallMidnight - offsetAt(midnight);
  return Math.round((midnight - now.getTime()) / 1000);
}
