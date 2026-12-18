import {
  compareDesc,
  formatDistanceToNowStrict,
  isToday,
  setHours,
} from "date-fns";
import type { InferGetStaticPropsType, PageConfig } from "next";
import Head from "next/head";
import Image from "next/image";
import { Fragment } from "react";
import { twMerge } from "tailwind-merge";
import {
  getBandsWeHavePlayedWith,
  getEvent,
  getUpcomingEvents,
} from "../lib/actions";
import FTVLogo from "../lib/ftv-logo.png";
import logoImg from "../lib/logo.png";
import { testimonials } from "../lib/reviews";
import { ScoreSkulls, SkullDefs } from "../lib/skull";

// No client-side JavaScript: the page is plain HTML, so there is nothing to hydrate.
export const config: PageConfig = { unstable_runtimeJS: false };

export async function getStaticProps() {
  const nextShows = await getUpcomingEvents(6777179);
  const bands = await getBandsWeHavePlayedWith();
  const [nextShow, ticketLink] = nextShows[0]?.uri
    ? await Promise.all([
        getEvent(nextShows[0].id),
        fetch(nextShows[0].uri)
          .then((r) => r.text())
          .then((html) => {
            const path = html.match(/(\/tickets\/[0-9]+\?)/)?.[1];
            return path ? new URL(path, "https://www.songkick.com").href : null;
          }),
      ])
    : [];
  const concertIds = testimonials.flatMap((t) => t.songkickId ?? []);
  const concerts = Object.fromEntries(
    await Promise.all(
      concertIds.map(async (id) => [id, (await getEvent(id)) ?? null] as const),
    ),
  );

  return {
    props: {
      nextShows,
      nextShow: nextShow ?? null,
      ticketLink: ticketLink ?? null,
      concerts,
      bandsWeHavePlayedWith: bands.map((band) => ({
        id: band.id,
        uri: band.uri,
        displayName: band.displayName,
        knownToHaveAProfilePicture:
          "knownToHaveAProfilePicture" in band &&
          Boolean(band.knownToHaveAProfilePicture),
      })),
    },
    // Songkick data: regenerate every 200 minutes.
    revalidate: 12000,
  };
}

export default function Home({
  nextShows,
  nextShow,
  ticketLink,
  concerts,
  bandsWeHavePlayedWith,
}: InferGetStaticPropsType<typeof getStaticProps>) {
  // Structured data for search engines: the band, the new album and upcoming shows.
  const bandRef = {
    "@type": "MusicGroup",
    "@id": "https://exelerate.dk/#band",
    name: "Exelerate",
    url: "https://exelerate.dk",
  };
  const jsonLd = {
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
          "Stefan Jensen",
          "Io Klarstrup",
          "Mads Nikolai Sørensen",
          "Stig Eilsøe-Madsen",
        ].map((name) => ({ "@type": "Person", name })),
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
      ...nextShows.map((show) => ({
        "@type": show.type === "Festival" ? "Festival" : "MusicEvent",
        name: show.displayName,
        startDate: show.start.datetime ?? String(show.start.date),
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        url: show.uri,
        location: {
          "@type": "Place",
          name: show.venue?.displayName ?? show.location.city,
          address: show.location.city,
        },
        performer: show.performance.map((p) =>
          p.displayName === "Exelerate"
            ? bandRef
            : { "@type": "MusicGroup", name: p.displayName, url: p.artist.uri },
        ),
      })),
    ],
  };

  return (
    <>
      <Head>
        <title>Exelerate</title>
        <meta name="description" content="Danish Power Thrash Metal quartet from Copenhagen" />
        {[
          "Io Klarstrup",
          "Stefan Jensen",
          "Stig Eilsøe-Madsen",
          "Mads Nikolai Sørensen",
          "Exelerate",
        ].map((author) => (
          <meta key={author} name="author" content={author} />
        ))}
        <link rel="canonical" href="https://exelerate.dk" />
        <link rel="icon" href="/icon.png" sizes="512x512" type="image/png" />
        <meta property="og:title" content="Exelerate" />
        <meta property="og:description" content="Danish Power Thrash Metal quartet from Copenhagen" />
        <meta property="og:url" content="https://exelerate.dk" />
        <meta property="og:site_name" content="Exelerate" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://exelerate.dk/opengraph-image.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Exelerate" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Exelerate" />
        <meta name="twitter:description" content="Danish Power Thrash Metal quartet from Copenhagen" />
        <meta name="twitter:image" content="https://exelerate.dk/opengraph-image.jpg" />
        <meta name="twitter:image:alt" content="Exelerate" />
      </Head>
      <script
        type="application/ld+json"
        // oxlint-disable-next-line react/no-danger -- JSON-LD; "<" is escaped below
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c"),
        }}
      />
      <SkullDefs />
      <Image
        src={logoImg.src}
        alt=""
        width={300}
        height={378}
        preload
        style={{
          height: "35vh",
          filter: "blur(6px)",
          width: `${0.35 * (logoImg.width / logoImg.height) * 100}vh`,
        }}
        className="mx-auto block"
      />
      <Image
        src={logoImg.src}
        alt=""
        width={300}
        height={378}
        preload
        style={{
          height: "35vh",
          marginTop: "-35.125vh",
          filter: "blur(3px)",
          width: `${0.35 * (logoImg.width / logoImg.height) * 100}vh`,
        }}
        className="mx-auto block"
      />
      <Image
        src={logoImg.src}
        alt="Exelerate"
        width={300}
        height={378}
        preload
        style={{
          height: "35vh",
          marginTop: "-35.125vh",
          width: `${0.35 * (logoImg.width / logoImg.height) * 100}vh`,
          filter: "invert(1)",
        }}
        className="mx-auto block"
      />
      <a
        href="https://fromthevaults.dk/"
        target="_blank"
        title="From The Vaults"
        className="ftvLink fixed top-[3vh] right-[6vw] z-1"
      >
        <Image
          src={FTVLogo}
          width={75}
          height={85}
          alt="From The Vaults"
          className="h-auto w-auto max-w-[7.5vh]"
        />
      </a>
      <div className="text-center text-5xl lg:text-8xl my-[4vh] text-shadow-lg text-shadow-black/40">
        <div className="text-[#ccc] text-2xl lg:text-5xl leading-none">
          NEW ALBUM
        </div>
        <span className="-ml-3">&quot;</span>
        <a href="https://exelerate.bandcamp.com/album/hell-for-the-helpless">
          HELL FOR <span className="whitespace-nowrap">THE HELPLESS</span>
        </a>
        <span className="tracking-[-2em]">&quot;</span>
        <div className="text-white text-4xl lg:text-7xl leading-[0.8]">
          STREAMING EVERYWHERE
        </div>
      </div>
      <div className="mx-auto text-shadow-lg text-shadow-black/80 items-start relative">
        {nextShow ? (
          <center className="nextGig text-3xl lg:text-6xl my-[4vh]">
            Next show is{" "}
            <span>
              {isToday(new Date(nextShow.start.datetime)) ? null : <>in </>}
              <a target="_blank" href={nextShow.uri}>
                <time
                  title={`${nextShow.start.date}  ${nextShow.start.time}`}
                  dateTime={nextShow.start.datetime || undefined}
                >
                  {isToday(new Date(nextShow.start.datetime)) ? (
                    <>today</>
                  ) : (
                    formatDistanceToNowStrict(
                      new Date(
                        nextShow.start.datetime ||
                          setHours(new Date(nextShow.start.date), 16) ||
                          "",
                      ),
                      { unit: "day" },
                    )
                  )}
                </time>
              </a>{" "}
              at
            </span>{" "}
            <a
              className="venue"
              target="_blank"
              href={
                nextShow.venue?.website ||
                `https://maps.google.com/maps?q=${
                  (nextShow.venue && nextShow.venue.displayName) ||
                  nextShow.location.city
                }`
              }
            >
              <span className="whitespace-nowrap">
                {nextShow.series?.displayName ||
                  (nextShow.venue.id && nextShow.venue.displayName) ||
                  nextShow.location.city}
              </span>
            </a>
            {nextShow.performance.length > 1 ? (
              <>
                {" "}
                with{" "}
                <span className="otherHeadliners">
                  {nextShow.performance
                    .filter((p) => p.displayName !== "Exelerate")
                    .map((p, i, arr) => (
                      <Fragment key={p.artist.id}>
                        {i === 0 ? null : i === arr.length - 1 ? (
                          <> and </>
                        ) : (
                          <>, </>
                        )}
                        <a target="_blank" href={p.artist.uri}>
                          <em>{p.displayName.replace(" (DK)", "")}</em>
                        </a>
                      </Fragment>
                    ))}
                </span>
              </>
            ) : null}
            {ticketLink ? (
              <>
                <br />
                <a
                  target="_blank"
                  href={ticketLink}
                  style={{ fontSize: "1.25em" }}
                >
                  Get tickets
                </a>
              </>
            ) : null}
            {nextShows.length > 1 ? (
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
                    {nextShows.length - 1} future{" "}
                    {nextShows.length - 1 === 1 ? "show" : "shows"}
                  </big>
                </a>
              </span>
            ) : null}
          </center>
        ) : null}
        <div
          className={twMerge(
            "max-w-360 mx-auto leading-none text-4xl lg:text-7xl gap-x-[6vw] lg:gap-x-0 gap-y-[1vh] lg:gap-y-0",
            "self-stretch flex flex-row  justify-around flex-wrap",
            "my-[4vh]",
          )}
        >
          <a
            href="https://www.facebook.com/Exelerateband"
            title="Main social"
            target="_blank"
            className="flex-1 text-center"
          >
            Facebook
          </a>
          <a
            href="https://www.instagram.com/exeleratedk"
            title="Secondary social"
            target="_blank"
            className="flex-1 text-center"
          >
            Instagram
          </a>
          <a
            href="https://open.spotify.com/artist/0jRw54h5J5HeIkexDiOHZC"
            title="song downloading/purchasing"
            target="_blank"
            className="flex-1 text-center"
          >
            Spotify
          </a>
          <a
            href="https://youtube.com/user/ExelerateDK"
            title="Videos"
            target="_blank"
            className="flex-1 text-center"
          >
            YouTube
          </a>
        </div>
      </div>
      <ul className="reviews relative z-2 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-y-6 max-w-400 mx-auto gap-x-4 grid-flow-dense">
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
                ? concerts[testimonial.songkickId]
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
                        href={testimonial.url}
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
                                title={`${songkickConcert.start.date}  ${songkickConcert.start.time}`}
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
                          &quot; (
                          {testimonial.release.releaseDate.getFullYear()})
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
                    <p className={`q${quoteSize}`}>{testimonial.pullQuote}</p>
                  </div>
                </li>
              );
            })}
      </ul>
      <div
        className="text-center text-5xl lg:text-8xl my-[4vh] text-shadow-lg text-shadow-black/40"
        id="playmates"
      >
        <div className="text-white text-4xl lg:text-7xl leading-[0.8]">
          FRIENDS, FAMILY &amp; PLAYMATES:
        </div>
      </div>
      <div className="lazyBands">
        <div className="grid gap-4 max-w-400 mx-auto my-[4vh] text-shadow-lg justify-center items-center place-content-center content-center text-shadow-black/40 grid-cols-[repeat(auto-fill,minmax(120px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
          {bandsWeHavePlayedWith
            .filter(
              (band) =>
                "knownToHaveAProfilePicture" in band &&
                band.knownToHaveAProfilePicture,
            )
            .map((band) => (
              <a
                key={band.id}
                href={band.uri}
                target="_blank"
                style={{
                  backgroundImage: `url(https://images.sk-static.com/images/media/profile_images/artists/${band.id}/huge_avatar)`,
                }}
              >
                {band.displayName.replace(" (DK)", "")}
              </a>
            ))}
        </div>
        <div className="grid gap-4 max-w-400 mx-auto my-[4vh] text-shadow-lg justify-center items-center place-content-center content-center text-shadow-black/40 grid-cols-[repeat(auto-fill,minmax(120px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
          {bandsWeHavePlayedWith
            .filter(
              (band) =>
                !(
                  "knownToHaveAProfilePicture" in band &&
                  band.knownToHaveAProfilePicture
                ),
            )
            .toSorted((a, b) => a.displayName.localeCompare(b.displayName))
            .map((band) => (
              <a
                key={band.id}
                href={band.uri}
                target="_blank"
                style={{
                  backgroundImage: `url(https://images.sk-static.com/images/media/profile_images/artists/${band.id}/huge_avatar)`,
                }}
              >
                {band.displayName.replace(" (DK)", "")}
              </a>
            ))}
        </div>
      </div>
    </>
  );
}
