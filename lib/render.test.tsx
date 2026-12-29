import { afterAll, beforeAll, expect, setSystemTime, test } from "bun:test";
import { renderPage } from "./render";
import snapshot from "./songkick-snapshot.json";

// Songkick is played by the saved snapshot, so the tests need no network and can
// count how often the page asks.
const saved: Record<string, unknown> = snapshot;
const realFetch = globalThis.fetch;
let requests = 0;
let songkickIsDown = false;

beforeAll(() => {
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    requests++;
    const url = new URL(input instanceof Request ? input.url : input);
    if (init?.method === "HEAD") {
      return new Response(null, { headers: { "content-length": "5000" } });
    }
    if (url.host !== "api.songkick.com") return new Response("<html></html>");
    if (songkickIsDown) return Response.json({}, { status: 503 });
    url.searchParams.delete("apikey");
    const path = url.pathname.replace("/api/3.0/", "") + url.search;
    return path in saved
      ? Response.json(saved[path])
      : Response.json({}, { status: 404 });
  }) as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = realFetch;
  setSystemTime();
});

const start = Date.parse("2026-06-01T10:00:00Z");
const minutes = (n: number) => new Date(start + n * 60_000);

test("renders in quick succession share one round of Songkick requests", async () => {
  setSystemTime(minutes(0));
  const first = await renderPage();
  const oneRound = requests;
  expect(oneRound).toBeGreaterThan(10);
  expect(first.stale).toBe(false);
  expect(first.html).toStartWith("<!DOCTYPE html>");

  setSystemTime(minutes(4));
  const second = await renderPage();
  expect(requests).toBe(oneRound);
  expect(second.stale).toBe(false);
  expect(second.html).toContain("Exelerate");
});

test("after five minutes Songkick is asked again, once for renders that overlap", async () => {
  setSystemTime(minutes(6));
  const before = requests;
  await renderPage();
  const oneRound = requests - before;
  expect(oneRound).toBeGreaterThan(10);

  setSystemTime(minutes(12));
  await Promise.all([renderPage(), renderPage(), renderPage()]);
  expect(requests - before).toBe(2 * oneRound);
});

test("answers from the saved snapshot are marked stale and kept for a minute only", async () => {
  songkickIsDown = true;
  setSystemTime(minutes(20));
  const before = requests;
  const first = await renderPage();
  const oneRound = requests - before;
  expect(first.stale).toBe(true);

  // Within the minute: the same answer, still marked stale, without asking.
  setSystemTime(new Date(minutes(20).getTime() + 30_000));
  expect((await renderPage()).stale).toBe(true);
  expect(requests - before).toBe(oneRound);

  // Songkick is back: the next render after the minute is fresh again.
  songkickIsDown = false;
  setSystemTime(minutes(22));
  expect((await renderPage()).stale).toBe(false);
  expect(requests - before).toBeGreaterThan(oneRound);
});
