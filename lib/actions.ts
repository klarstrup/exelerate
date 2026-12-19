import { Songkick } from "./songkick";
import { fetchSongkick, hasProfilePicture } from "./songkick-api";

/** Collects every page of a paginated event list (50 per page). */
const getAllEvents = async (path: string) => {
  const events: Songkick.Event[] = [];
  for (let page = 1; ; page++) {
    // oxlint-disable-next-line no-await-in-loop -- each page says if there is another
    const { resultsPage } = await fetchSongkick<{ event: Songkick.Event[] }>(
      page === 1 ? path : `${path}?page=${page}`,
    );
    const pageEvents = resultsPage.results.event ?? [];
    events.push(...pageEvents);
    if (!pageEvents.length || events.length >= (resultsPage.totalEntries ?? 0)) {
      return events;
    }
  }
};

export const getPastEvents = async (artistId: number) =>
  getAllEvents(`artists/${artistId}/gigography.json`);

export const getUpcomingEvents = async (artistId: number) =>
  getAllEvents(`artists/${artistId}/calendar.json`);

export const getEvent = async (eventId: number) =>
  fetchSongkick<{ event: Songkick.EventDetails }>(
    `events/${eventId}.json`,
  ).then(({ resultsPage }) => resultsPage.results.event);

export const searchArtists = async (query: string) =>
  fetchSongkick<{ artist: Songkick.Artist[] }>(
    `search/artists.json?query=${encodeURIComponent(query)}`,
  ).then(({ resultsPage }) => resultsPage.results.artist ?? []);

export const getArtistById = async (artistId: number) =>
  fetchSongkick<{ artist: Songkick.Artist & { onTourUntil?: string } }>(
    `artists/${artistId}.json`,
  ).then(({ resultsPage }) => resultsPage.results.artist ?? null);

type BandMetaData = {
  /** Only used when Songkick's image server cannot be asked; see below. */
  knownToHaveAProfilePicture?: boolean;
  uri?: string;
  hasExelerater?: boolean;
  mostRecentlyAt?: Date;
  playedWithCount?: number;
};
const bandMetaData = new Map<number, BandMetaData>([
  [10189431, { knownToHaveAProfilePicture: true }],
  [
    10413608,
    {
      knownToHaveAProfilePicture: true,
      playedWithCount: 1,
      mostRecentlyAt: new Date("2026-09-11"),
    },
  ],
  [
    9563419,
    {
      // Ethereal Kingdoms
      knownToHaveAProfilePicture: true,
      mostRecentlyAt: new Date("2022-08-27"),
      playedWithCount: 6,
    },
  ],
  [7313689, { knownToHaveAProfilePicture: true }],
  [10413808, { knownToHaveAProfilePicture: true }],
  [
    1156526,
    {
      // Street Fighter
      knownToHaveAProfilePicture: true,
      mostRecentlyAt: new Date("2024-05-11"),
      playedWithCount: 3,
    },
  ],

  [6777179, { knownToHaveAProfilePicture: true }],
  [8972589, { knownToHaveAProfilePicture: true }],
  [9117009, { knownToHaveAProfilePicture: true }],
  [287767, { knownToHaveAProfilePicture: true }],
  [6647854, { knownToHaveAProfilePicture: true }],
  [7659254, { knownToHaveAProfilePicture: true }],
  [7737794, { knownToHaveAProfilePicture: true }],
  [97697, { knownToHaveAProfilePicture: true }],
  [496765, { knownToHaveAProfilePicture: true }],
  [8065348, { knownToHaveAProfilePicture: true }],
  [8717679, { knownToHaveAProfilePicture: true }],
  [701479, { knownToHaveAProfilePicture: true }],
  [5336153, { knownToHaveAProfilePicture: true }],
  [10151949, { knownToHaveAProfilePicture: true }],
  [9543069, { knownToHaveAProfilePicture: true }],
  [8706753, { knownToHaveAProfilePicture: true }],
  [173674, { knownToHaveAProfilePicture: true }],
  [5216478, { knownToHaveAProfilePicture: true }],
  [1654632, { knownToHaveAProfilePicture: true }],
  [8446963, { knownToHaveAProfilePicture: true }],
  [4876603, { knownToHaveAProfilePicture: true }],
  [
    33969, // Manticora
    {
      knownToHaveAProfilePicture: true,
      uri: "https://www.manticora.dk/",
    },
  ],
  [477845, { knownToHaveAProfilePicture: true }],
  [10095150, { knownToHaveAProfilePicture: true }],
  [10326019, { knownToHaveAProfilePicture: true }],
  [10408671, { knownToHaveAProfilePicture: true }],
  [10145975, { knownToHaveAProfilePicture: true }],
  [10268652, { knownToHaveAProfilePicture: true }],
  [4242016, { knownToHaveAProfilePicture: true }],
  [10089035, { knownToHaveAProfilePicture: true }],
  [9476064, { knownToHaveAProfilePicture: true }],
  [7641719, { knownToHaveAProfilePicture: true }],
  [7313694, { knownToHaveAProfilePicture: true }],
  [7860594, { knownToHaveAProfilePicture: true }],
  [4956413, { knownToHaveAProfilePicture: true }],
  [8704733, { knownToHaveAProfilePicture: true }],
  [10338546, { knownToHaveAProfilePicture: true }],
  [7313684, { knownToHaveAProfilePicture: true }],
  [137334, { knownToHaveAProfilePicture: true }],
  [10418182, { knownToHaveAProfilePicture: true }],
]);

export async function getBandsWeHavePlayedWith() {
  const now = new Date();
  const [upcomingEvents, pastEvents, ...additionalArtists] = await Promise.all([
    getUpcomingEvents(6777179), // Exelerate
    getPastEvents(6777179), // Exelerate
    getArtistById(1156526), // Street Fighter
    getArtistById(10189431), // Vulvatorious
    getArtistById(10413608), // Dødnavn!
    getArtistById(9563419), // Ethereal Kingdoms
    getArtistById(7313689), // Maelsteria
    getArtistById(10413808), // Praeludium
    getArtistById(10418182), // Liuwina
  ]);

  const bandsWeHavePlayedWith = new Map<
    number,
    Songkick.Artist & {
      playedWithCount: number;
      mostRecentlyAt: Date;
      soonestAt: Date;
    }
  >();
  for (const event of [...upcomingEvents, ...pastEvents]) {
    if (event.type !== "Concert") continue;
    for (const performance of event.performance) {
      if (performance.artist.id === 6777179) continue;
      const existingEntry = bandsWeHavePlayedWith.get(performance.artist.id);
      const playedWithCount = (existingEntry?.playedWithCount || 0) + 1;
      const mostRecentlyAt =
        existingEntry?.mostRecentlyAt &&
        existingEntry.mostRecentlyAt > new Date(event.start.date)
          ? existingEntry.mostRecentlyAt
          : new Date(event.start.date);
      const bandMeta = bandMetaData.get(performance.artist.id);
      bandsWeHavePlayedWith.set(performance.artist.id, {
        ...performance.artist,
        playedWithCount,
        mostRecentlyAt,
        soonestAt: new Date(event.start.date),
        ...bandMeta,
      });
    }
  }
  for (const artist of additionalArtists) {
    if (!artist) continue;
    const existingEntry = bandsWeHavePlayedWith.get(artist.id);
    const playedWithCount = existingEntry?.playedWithCount || 0;
    const mostRecentlyAt = existingEntry?.mostRecentlyAt || new Date(0);
    const bandMeta = bandMetaData.get(artist.id);
    bandsWeHavePlayedWith.set(artist.id, {
      ...existingEntry,
      ...artist,
      playedWithCount,
      mostRecentlyAt,
      soonestAt: artist.onTourUntil
        ? new Date(artist.onTourUntil)
        : new Date(0),
      ...bandMeta,
    });
  }

  // Ask Songkick's image server which bands have a picture. If it cannot say,
  // fall back to the hand-kept flag in bandMetaData.
  const bands = await Promise.all(
    Array.from(bandsWeHavePlayedWith.values(), async (band) => ({
      ...band,
      hasProfilePicture:
        (await hasProfilePicture(band.id)) ??
        Boolean(bandMetaData.get(band.id)?.knownToHaveAProfilePicture),
    })),
  );

  return bands
    .toSorted((a, b) => a.displayName.localeCompare(b.displayName))
    .toSorted((a, b) => b.mostRecentlyAt.getTime() - a.mostRecentlyAt.getTime())
    .toSorted((a, b) => b.playedWithCount - a.playedWithCount)
    .toSorted((a, b) => {
      if (b.soonestAt < now && a.soonestAt < now) return 0;
      if (b.soonestAt < now) return -1;
      if (a.soonestAt < now) return 1;
      return a.soonestAt.getTime() - b.soonestAt.getTime();
    })
    .toSorted(
      (a, b) => Number(b.hasProfilePicture) - Number(a.hasProfilePicture),
    );
}
