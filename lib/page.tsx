import { compareDesc, setHours } from "date-fns";
import { Fragment } from "react";
import { getBandsWeHavePlayedWith, getEvent } from "./actions";
import assets from "./assets.generated.json";
import { todayInCopenhagen } from "./dates";
import { jsonLd, musicEvent } from "./event-schema";
import {
  getUpcomingShows,
  otherPerformers,
  statusLabel,
  venueLink,
} from "./shows";
import { profilePictureUrl } from "./songkick-api";
import { testimonials } from "./reviews";
import { ScoreSkulls, SkullDefs } from "./skull";

/** Everything the page needs from Songkick. */
export async function loadPageData() {
  const concertIds = testimonials.flatMap((t) => t.songkickId ?? []);
  const [shows, bandsWeHavePlayedWith, concertEntries] = await Promise.all([
    getUpcomingShows(),
    getBandsWeHavePlayedWith(),
    Promise.all(
      concertIds.map(async (id) => [id, await getEvent(id)] as const),
    ),
  ]);

  return { shows, concerts: new Map(concertEntries), bandsWeHavePlayedWith };
}

/** Where promoters and venues reach the band. */
const contactEmail = "booking@exelerate.dk";

/** Tooltip text for a show's date; Songkick has no start time for some shows. */
const dateAndTime = (start: { date: unknown; time?: string | null }) =>
  [start.date, start.time].filter(Boolean).join("  ");

/** Whole days from today (in Copenhagen) to a YYYY-MM-DD date. */
const daysUntil = (date: string) =>
  Math.round((Date.parse(date) - Date.parse(todayInCopenhagen())) / 86_400_000);

const { logo, ftvLogo } = assets;
// The three stacked logos are 35vh tall; this is the matching width.
const logoWidth = `${0.35 * (logo.width / logo.height) * 100}vh`;

export function Home({
  shows,
  concerts,
  bandsWeHavePlayedWith,
}: Awaited<ReturnType<typeof loadPageData>>) {
  // Cancelled and postponed shows are not announced (search engines still get them, marked).
  // Nor is a show that is over: Songkick can go on listing one after its last day, and it
  // would be announced as "today".
  const today = todayInCopenhagen();
  const showsThatAreOn = shows.filter(
    (show) => !statusLabel(show) && (show.endDate ?? show.date) >= today,
  );
  const nextShow = showsThatAreOn.at(0);
  const daysLeft = nextShow ? daysUntil(nextShow.date) : 0;
  const others = nextShow ? otherPerformers(nextShow) : [];

  // Structured data for search engines: the band and the new album (the shows follow below).
  const bandRef = {
    "@type": "MusicGroup",
    "@id": "https://exelerate.dk/#band",
    name: "Exelerate",
    url: "https://exelerate.dk",
  };
  const bandJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        ...bandRef,
        description: "Danish Power Thrash Metal quartet from Copenhagen",
        genre: ["Power Metal", "Thrash Metal"],
        foundingLocation: { "@type": "City", name: "Copenhagen" },
        image: "https://exelerate.dk/opengraph-image.jpg",
        logo: "https://exelerate.dk/icon.png",
        member: [
          ["Stefan Jensen", "Singer", "Rhythm Guitarist"],
          ["Io Klarstrup", "Bass Guitarist"],
          ["Mads Nikolai Sørensen", "Lead Guitarist"],
          ["Stig Eilsøe-Madsen", "Drummer"],
        ].map(([name, ...jobTitle]) => ({ "@type": "Person", name, jobTitle })),
        album: {
          "@type": "MusicAlbum",
          name: "Hell for the Helpless",
          byArtist: { "@id": bandRef["@id"] },
          url: "https://exelerate.bandcamp.com/album/hell-for-the-helpless",
        },
        sameAs: [
          "https://www.facebook.com/Exelerateband",
          "https://www.instagram.com/exeleratedk",
          "https://open.spotify.com/artist/0jRw54h5J5HeIkexDiOHZC",
          "https://youtube.com/user/ExelerateDK",
          "https://exelerate.bandcamp.com",
          "https://www.songkick.com/artists/6777179-exelerate",
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(bandJsonLd),
        }}
      />
      {shows.length ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(shows.map(musicEvent)) }}
        />
      ) : null}
      <SkullDefs />
      <img
        src={logo.src}
        srcSet={logo.srcSet}
        sizes={logo.sizes}
        fetchPriority="high"
        alt=""
        width={300}
        height={378}
        decoding="async"
        style={{
          height: "35vh",
          filter: "blur(6px)",
          width: logoWidth,
        }}
        className="mx-auto block"
      />
      <img
        src={logo.src}
        srcSet={logo.srcSet}
        sizes={logo.sizes}
        fetchPriority="high"
        alt=""
        width={300}
        height={378}
        decoding="async"
        style={{
          height: "35vh",
          marginTop: "-35.125vh",
          filter: "blur(3px)",
          width: logoWidth,
        }}
        className="mx-auto block"
      />
      {/* The page's main heading, for screen readers and search engines. */}
      <h1>
        <img
          src={logo.src}
          srcSet={logo.srcSet}
          sizes={logo.sizes}
          fetchPriority="high"
          alt="Exelerate"
          width={300}
          height={378}
          decoding="async"
          style={{
            height: "35vh",
            marginTop: "-35.125vh",
            width: logoWidth,
            filter: "invert(1)",
          }}
          className="mx-auto block"
        />
      </h1>
      <a
        href="https://fromthevaults.dk/"
        target="_blank"
        title="From The Vaults"
        className="ftvLink fixed top-[3vh] right-[6vw] z-1"
      >
        <img
          src={ftvLogo.src}
          srcSet={ftvLogo.srcSet}
          sizes={ftvLogo.sizes}
          width={75}
          height={85}
          alt="From The Vaults"
          loading="lazy"
          decoding="async"
          className="h-auto w-auto max-w-[7.5vh]"
        />
      </a>
      <div className="text-center text-5xl lg:text-8xl my-[4vh] text-shadow-lg text-shadow-black/40">
        <div className="text-2xl lg:text-5xl leading-none">NEW ALBUM</div>
        <span className="-ml-3">&quot;</span>
        <a href="https://exelerate.bandcamp.com/album/hell-for-the-helpless">
          HELL FOR <span className="whitespace-nowrap">THE HELPLESS</span>
        </a>
        <span className="tracking-[-2em]">&quot;</span>
        <div className="text-white text-4xl lg:text-7xl leading-[0.8]">
          STREAMING EVERYWHERE
        </div>
      </div>
      <div className="text-shadow-lg text-shadow-black/80">
        {nextShow ? (
          <div className="nextGig text-3xl lg:text-6xl my-[4vh]">
            Next show is{" "}
            <span>
              {daysLeft > 0 ? <>in </> : null}
              <a target="_blank" href={nextShow.uri}>
                <time
                  title={dateAndTime(nextShow)}
                  dateTime={nextShow.datetime ?? nextShow.date}
                >
                  {daysLeft > 0 ? (
                    <>
                      {daysLeft} {daysLeft === 1 ? "day" : "days"}
                    </>
                  ) : (
                    <>today</>
                  )}
                </time>
              </a>{" "}
              at
            </span>{" "}
            <a className="venue" target="_blank" href={venueLink(nextShow)}>
              <span className="whitespace-nowrap">
                {nextShow.seriesName ||
                  (nextShow.venue.id && nextShow.venue.name) ||
                  nextShow.city}
              </span>
            </a>
            {others.length ? (
              <>
                {" "}
                with{" "}
                <span className="otherHeadliners">
                  {others.map((p, i, arr) => (
                    <Fragment key={p.id}>
                      {i === 0 ? null : i === arr.length - 1 ? (
                        <> and </>
                      ) : (
                        <>, </>
                      )}
                      <a target="_blank" href={p.uri}>
                        <em>{p.name.replace(" (DK)", "")}</em>
                      </a>
                    </Fragment>
                  ))}
                </span>
              </>
            ) : null}
            {nextShow.ticketLink ? (
              <>
                <br />
                <a
                  target="_blank"
                  href={nextShow.ticketLink}
                  style={{ fontSize: "1.25em" }}
                >
                  Get tickets
                </a>
              </>
            ) : null}
            {showsThatAreOn.length > 1 ? (
              <span
                className="whitespace-nowrap"
                style={{ fontSize: "0.75em" }}
              >
                <br />+
                <a
                  target="_blank"
                  href={`https://www.songkick.com/artists/6777179-exelerate`}
                >
                  <big>
                    {showsThatAreOn.length - 1} future{" "}
                    {showsThatAreOn.length - 1 === 1 ? "show" : "shows"}
                  </big>
                </a>
              </span>
            ) : null}
          </div>
        ) : null}
        <div className="max-w-360 mx-auto leading-none text-4xl lg:text-7xl gap-x-[6vw] lg:gap-x-0 gap-y-[1vh] lg:gap-y-0 flex justify-around flex-wrap my-[4vh]">
          <a
            href="https://www.facebook.com/Exelerateband"
            title="Facebook"
            target="_blank"
            className="flex-1 text-center"
          >
            Facebook
          </a>
          <a
            href="https://www.instagram.com/exeleratedk"
            title="Instagram"
            target="_blank"
            className="flex-1 text-center"
          >
            Instagram
          </a>
          <a
            href="https://open.spotify.com/artist/0jRw54h5J5HeIkexDiOHZC"
            title="Spotify"
            target="_blank"
            className="flex-1 text-center"
          >
            Spotify
          </a>
          <a
            href="https://youtube.com/user/ExelerateDK"
            title="YouTube"
            target="_blank"
            className="flex-1 text-center"
          >
            YouTube
          </a>
        </div>
      </div>
      <ul
        aria-label="Reviews"
        className="reviews relative z-2 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-y-6 max-w-400 mx-auto gap-x-4 grid-flow-dense"
      >
        {Array.from(testimonials)
          .toSorted((a, b) => compareDesc(a.date, b.date))
          .toSorted((a, b) =>
            a.score && a.scoreMax && b.score && b.scoreMax
              ? b.score / b.scoreMax - a.score / a.scoreMax
              : b.score && b.scoreMax
                ? 1
                : a.score && a.scoreMax
                  ? -1
                  : 0,
          )
          .toSorted((a, b) => {
            const aDate = a.release?.releaseDate ?? a.showTime;
            const bDate = b.release?.releaseDate ?? b.showTime;

            return aDate && bDate
              ? compareDesc(aDate, bDate)
              : bDate
                ? 1
                : aDate
                  ? -1
                  : 0;
          })
          .map((testimonial) => {
            const songkickConcert = testimonial.songkickId
              ? concerts.get(testimonial.songkickId)
              : undefined;

            // 0-3: how much the score earns the card in width and type size.
            const ratio =
              testimonial.score && testimonial.scoreMax
                ? testimonial.score / testimonial.scoreMax
                : 0;
            const tier =
              ratio >= 1 ? 3 : ratio >= 0.9 ? 2 : ratio >= 0.75 ? 1 : 0;
            // Shorter quotes get bigger type; see the .q0-.q9 steps in globals.css.
            const { length } = testimonial.pullQuote;
            const lengthStep =
              length > 160
                ? 0
                : length > 80
                  ? 1
                  : length > 40
                    ? 2
                    : length > 20
                      ? 3
                      : length > 10
                        ? 4
                        : 5;
            const quoteSize = lengthStep + [0, 2, 3, 4][tier];

            return (
              <li
                key={testimonial.url}
                className={tier ? `t${tier}` : undefined}
              >
                <div>
                  <div>
                    <a
                      href={
                        "originalGone" in testimonial
                          ? testimonial.archiveUrl
                          : testimonial.url
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {testimonial.source}
                    </a>
                    {testimonial.type === "concert" && songkickConcert ? (
                      <a
                        href={`https://www.songkick.com/concerts/${testimonial.songkickId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {songkickConcert ? (
                          <>
                            <span>
                              {songkickConcert.venue?.displayName ||
                                songkickConcert.location.city}
                            </span>
                            ,{" "}
                            <time
                              title={dateAndTime(songkickConcert.start)}
                              dateTime={
                                songkickConcert.start.datetime ??
                                String(songkickConcert.start.date)
                              }
                            >
                              {new Date(
                                songkickConcert.start.datetime ||
                                  setHours(
                                    new Date(songkickConcert.start.date),
                                    16,
                                  ) ||
                                  "",
                              ).toLocaleDateString("da-DK", {
                                timeZone: "Europe/Copenhagen",
                              })}
                            </time>
                          </>
                        ) : (
                          "Concert"
                        )}
                      </a>
                    ) : testimonial.type === "release" &&
                      testimonial.release ? (
                      <a
                        href={`https://www.metal-archives.com/albums/x/x/${testimonial.release.metalArchivesAlbumId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="release"
                      >
                        &quot;
                        {testimonial.release.title}
                        &quot; ({testimonial.release.releaseDate.getFullYear()})
                      </a>
                    ) : null}
                  </div>

                  {testimonial.score && testimonial.scoreMax ? (
                    <ScoreSkulls
                      score={testimonial.score}
                      scoreMax={testimonial.scoreMax}
                    />
                  ) : null}
                </div>
                <div>
                  <p className={`q${quoteSize}`} lang={testimonial.lang}>
                    {testimonial.pullQuote}
                  </p>
                </div>
              </li>
            );
          })}
      </ul>
      <div
        className="text-center text-5xl lg:text-8xl my-[4vh] text-shadow-lg text-shadow-black/40"
        id="playmates"
      >
        <h2 className="text-white text-4xl lg:text-7xl leading-[0.8]">
          FRIENDS, FAMILY &amp; PLAYMATES:
        </h2>
      </div>
      <div className="lazyBands">
        <div className="grid gap-4 max-w-400 mx-auto my-[4vh] items-center place-content-center grid-cols-[repeat(auto-fill,minmax(120px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
          {bandsWeHavePlayedWith
            .filter((band) => band.hasProfilePicture)
            .map((band) => (
              <a
                key={band.id}
                href={band.uri}
                target="_blank"
                style={{ backgroundImage: `url(${profilePictureUrl(band.id)})` }}
              >
                {band.displayName.replace(" (DK)", "")}
              </a>
            ))}
        </div>
        <div className="grid gap-4 max-w-400 mx-auto my-[4vh] items-center place-content-center grid-cols-[repeat(auto-fill,minmax(120px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
          {bandsWeHavePlayedWith
            .filter((band) => !band.hasProfilePicture)
            .toSorted((a, b) => a.displayName.localeCompare(b.displayName))
            .map((band) => (
              // No picture: Songkick only has a blank placeholder for these.
              <a key={band.id} href={band.uri} target="_blank">
                {band.displayName.replace(" (DK)", "")}
              </a>
            ))}
        </div>
      </div>
      {/* At the very end, so it moves nothing above it. */}
      <p className="text-center text-xl lg:text-3xl my-[4vh] text-shadow-lg text-shadow-black/40">
        Booking &amp; contact:{" "}
        <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
      </p>
    </>
  );
}
