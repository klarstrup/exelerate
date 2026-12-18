import {
  compareDesc,
  formatDistanceToNowStrict,
  isToday,
  setHours,
} from "date-fns";
import { cacheLife } from "next/cache";
import Image from "next/image";
import { Fragment } from "react";
import { twMerge } from "tailwind-merge";
import { getBandsWeHavePlayedWith } from "./actions";
import FTVLogo from "./ftv-logo.png";
import logoImg from "./logo.png";
import { testimonials } from "./reviews";
import { ScoreSkulls, SkullDefs } from "./skull";
import { Songkick } from "./songkick";

export default async function Home() {
  "use cache";
  // Songkick data: regenerate every 200 minutes, like the old per-fetch revalidate.
  cacheLife({ revalidate: 12000 });

  const nextShows: Songkick.Event[] | undefined = await fetch(
    `https://api.songkick.com/api/3.0/artists/6777179-exelerate/calendar.json?apikey=${process.env.SONGKICK_APIKEY}`,
  )
    .then((res) => res.json())
    .then((res) => res.resultsPage?.results?.event);
  const bandsWeHavePlayedWith = await getBandsWeHavePlayedWith();
  const [nextShow, ticketLink] = nextShows?.[0]?.uri
    ? await Promise.all([
        fetch(
          `https://api.songkick.com/api/3.0/events/${nextShows[0].id}.json?apikey=${process.env.SONGKICK_APIKEY}`,
        )
          .then((res) => res.json())
          .then(
            (res) =>
              res.resultsPage?.results?.event as
                | Songkick.EventDetails
                | undefined,
          ),
        fetch(nextShows[0].uri)
          .then((r) => r.text())
          .then((html) => {
            const path = html.match(/(\/tickets\/[0-9]+\?)/)?.[1];
            return path ? new URL(path, "https://www.songkick.com").href : null;
          }),
      ])
    : [];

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
      ...(nextShows ?? []).map((show) => ({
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
            {nextShows && nextShows.length > 1 ? (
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
      <ul className="relative z-2 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-y-6 max-w-400 mx-auto gap-x-4 grid-flow-dense">
        {await Promise.all(
          Array.from(testimonials)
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
            .map(async (testimonial) => {
              const songkickConcert = testimonial.songkickId
                ? await fetch(
                    `https://api.songkick.com/api/3.0/events/${testimonial.songkickId}.json?apikey=${process.env.SONGKICK_APIKEY}`,
                  )
                    .then((res) => res.json())
                    .then(
                      (res) =>
                        res.resultsPage?.results?.event as
                          | Songkick.EventDetails
                          | undefined,
                    )
                : undefined;

              const particularlyGood =
                testimonial.score &&
                (testimonial.scoreMax === 100
                  ? testimonial.score! / 10
                  : testimonial.score!) /
                  (testimonial.scoreMax === 100 ? 10 : testimonial.scoreMax) >=
                  0.75;

              const extremelyGood =
                testimonial.score &&
                (testimonial.scoreMax === 100
                  ? testimonial.score! / 10
                  : testimonial.score!) /
                  (testimonial.scoreMax === 100 ? 10 : testimonial.scoreMax) >=
                  0.9;

              const perfectlyGood =
                testimonial.score &&
                (testimonial.scoreMax === 100
                  ? testimonial.score! / 10
                  : testimonial.score!) /
                  (testimonial.scoreMax === 100 ? 10 : testimonial.scoreMax) >=
                  1;

              return (
                <li
                  key={testimonial.url}
                  className={
                    "p-2 lg:p-4 rounded-lg bg-gray-200/50 text-white shadow-lg shadow-black/40 flex flex-col justify-between backdrop-blur-sm " +
                    (perfectlyGood
                      ? "xl:col-span-4 lg:col-span-3 md:col-span-2"
                      : extremelyGood
                        ? "lg:col-span-3 md:col-span-2"
                        : particularlyGood
                          ? "md:col-span-2"
                          : "")
                  }
                >
                  <div className="flex items-start text-shadow-md text-shadow-black/40 justify-between">
                    <div className="flex flex-col flex-1">
                      <a
                        href={testimonial.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-shadow-md text-shadow-black/40 font-bold text-xl whitespace-nowrap"
                      >
                        {testimonial.source}
                      </a>
                      {testimonial.type === "concert" && songkickConcert ? (
                        <a
                          href={`https://www.songkick.com/concerts/${testimonial.songkickId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "white !important" }}
                          className="text-shadow-md text-shadow-black/40 whitespace-nowrap"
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
                          className="text-shadow-md text-shadow-black/40"
                          style={{ color: "white !important" }}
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
                  <div className="flex-1 flex flex-col justify-center items-center">
                    <p
                      className={
                        "text-gray-900 text-shadow-md text-shadow-white/10 text-justify text-pretty " +
                        (perfectlyGood
                          ? testimonial.pullQuote.length > 160
                            ? "text-4xl lg:text-5xl"
                            : testimonial.pullQuote.length > 80
                              ? "text-5xl lg:text-6xl"
                              : testimonial.pullQuote.length > 40
                                ? "text-6xl lg:text-7xl"
                                : testimonial.pullQuote.length > 20
                                  ? "text-7xl lg:text-8xl"
                                  : testimonial.pullQuote.length > 10
                                    ? "text-8xl lg:text-9xl"
                                    : "text-9xl lg:text-[12rem]"
                          : extremelyGood
                            ? testimonial.pullQuote.length > 160
                              ? "text-3xl lg:text-4xl"
                              : testimonial.pullQuote.length > 80
                                ? "text-4xl lg:text-5xl"
                                : testimonial.pullQuote.length > 40
                                  ? "text-5xl lg:text-6xl"
                                  : testimonial.pullQuote.length > 20
                                    ? "text-6xl lg:text-7xl"
                                    : testimonial.pullQuote.length > 10
                                      ? "text-7xl lg:text-8xl"
                                      : "text-8xl lg:text-9xl"
                            : particularlyGood
                              ? testimonial.pullQuote.length > 160
                                ? "text-2xl lg:text-3xl"
                                : testimonial.pullQuote.length > 80
                                  ? "text-3xl lg:text-4xl"
                                  : testimonial.pullQuote.length > 40
                                    ? "text-4xl lg:text-5xl"
                                    : testimonial.pullQuote.length > 20
                                      ? "text-5xl lg:text-6xl"
                                      : testimonial.pullQuote.length > 10
                                        ? "text-6xl lg:text-7xl"
                                        : "text-7xl lg:text-8xl"
                              : testimonial.pullQuote.length > 160
                                ? "text-lg lg:text-xl"
                                : testimonial.pullQuote.length > 80
                                  ? "text-xl lg:text-2xl"
                                  : testimonial.pullQuote.length > 40
                                    ? "text-2xl lg:text-3xl"
                                    : testimonial.pullQuote.length > 20
                                      ? "text-3xl lg:text-4xl"
                                      : testimonial.pullQuote.length > 10
                                        ? "text-4xl lg:text-5xl"
                                        : "text-5xl lg:text-6xl")
                      }
                    >
                      {testimonial.pullQuote}
                    </p>
                  </div>
                </li>
              );
            }),
        )}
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
                className="bandCard shadow-lg shadow-black/40 flex flex-1 rounded-[33%] justify-self-center items-end justify-center gap-2 text-xl lg:text-3xl leading-none aspect-square text-center"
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
                className="bandCard shadow-lg shadow-black/40 lex flex-1 rounded-[33px] justify-self-center items-end justify-center gap-2 text-xl lg:text-3xl leading-none text-center"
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
