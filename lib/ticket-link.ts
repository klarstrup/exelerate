// Songkick's API has no ticket data, so the ticket link is read from the public event page.

const SONGKICK_ORIGIN = "https://www.songkick.com";

const decodeEntities = (value: string) =>
  value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'");

const toTicketUrl = (raw: string) => {
  try {
    const url = new URL(decodeEntities(raw.trim()), SONGKICK_ORIGIN);
    if (url.protocol !== "https:") return null;
    // Relative paths must point at Songkick's ticket redirect, not some other page.
    if (url.origin === SONGKICK_ORIGIN && !url.pathname.startsWith("/tickets/"))
      return null;
    return url.href;
  } catch {
    return null;
  }
};

export function findTicketLink(html: string): string | null {
  // The "Buy tickets" button carries its target in data-ticket-path.
  for (const [, path] of html.matchAll(/data-ticket-path=["']([^"']+)["']/g)) {
    const url = toTicketUrl(path);
    if (url) return url;
  }
  // Fallback for markup changes: any Songkick ticket redirect path on the page.
  const path = html.match(/\/tickets\/\d+\??/)?.[0];
  return path ? toTicketUrl(path) : null;
}

export async function getTicketLink(eventUri: string): Promise<string | null> {
  try {
    const res = await fetch(eventUri, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      console.warn(`Ticket link for ${eventUri}: HTTP ${res.status}`);
      return null;
    }
    return findTicketLink(await res.text());
  } catch (error) {
    // A missing ticket link must never take the whole page down.
    console.warn(`Ticket link for ${eventUri}: ${(error as Error).message}`);
    return null;
  }
}
