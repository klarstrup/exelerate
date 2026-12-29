import type { ReactNode } from "react";
import assets from "./assets.generated.json";

// The base64 strings are tiny blurred stills, painted before anything loads.
const backgrounds = [
  {
    ...assets.backgrounds.madness,
    av1Codec: "av01.0.08M.08",
    placeholder:
      "/9j/2wBDAA4ODg4PDhASEhAXGBYYFyEfHBwfITIkJyQnJDJNMDgwMDgwTURSQz5DUkR6X1VVX3qMdnB2jKqYmKrWy9b/////2wBDAQ4ODg4PDhASEhAXGBYYFyEfHBwfITIkJyQnJDJNMDgwMDgwTURSQz5DUkR6X1VVX3qMdnB2jKqYmKrWy9b/////wgARCAA2AGADASIAAhEBAxEB/8QAGwAAAwEBAQEBAAAAAAAAAAAAAAIEAwEFBgf/xAAXAQADAQAAAAAAAAAAAAAAAAAAAQID/9oADAMBAAIQAxAAAAD82G0sxAkAoZOWRgD2Nw9+h8K66lUbjRbUdLtBuLF1WVR6MS6XZ47rmq49cVPryUT7XhpnnjNGK6BVgq2AySkAxABgABuFCKDOcCD/xAApEAACAgEDAgYBBQAAAAAAAAABAgARAwQhMRBREhMiQWFxMBQgMkKx/9oACAEBAAE/APxVPCYilmAHJMzoEyuouga3/Zi0z5d+B3Mz6UYUDB76DGxmlwq2ZQR4o2iwbmio9yDHdLIC7d7mnF5Us0Lu45JYkmyTGwn23gRf7GjMSYQwJN/cyagFT5Z3BhtjbEkwLXNL/sBsgItn5mm02QHzMrkATWa8OGx4uDy0M0bBDkYoTSNGNkzGgXCCx+Yyq4DAXCKPBgGMIXZvoQuTxsPiKN5iJQhwLozUajLlPqPp7DjoZp2ddPqCOCAp6BTkwgD3URg+JORvxFRn4FwYnIC0DXZhHx40TdrfsDcAs1MbAYioINm7+o9V83AN57wFRhYWbLDa+mDIP0+zbiwRMgYv6jSgVHyWPCuy9URi1AXXML7V4QJw3MsXL/BizPhNoasUZ/IxhRqX0//EAB8RAQADAAEEAwAAAAAAAAAAAAEAAhExAxIhYRAgIv/aAAgBAgEBPwDse3fgFcJarVxlaKy/T7DzOKEemcwtghhDNhlTWXW/Ms/mp6lsaj6m12cvgi/Wqx4ms//EAB0RAQACAgIDAAAAAAAAAAAAAAEAAhARMUEgITD/2gAIAQMBAT8A8A2y1GvM6moOKoe2Ws2dseo8Gd/D/9k=",
  },
  {
    ...assets.backgrounds.impendingDoom,
    av1Codec: "av01.0.05M.08",
    placeholder:
      "/9j/2wBDAA4ODg4PDhASEhAXGBYYFyEfHBwfITIkJyQnJDJNMDgwMDgwTURSQz5DUkR6X1VVX3qMdnB2jKqYmKrWy9b/////2wBDAQ4ODg4PDhASEhAXGBYYFyEfHBwfITIkJyQnJDJNMDgwMDgwTURSQz5DUkR6X1VVX3qMdnB2jKqYmKrWy9b/////wgARCAA2AGADASIAAhEBAxEB/8QAGwAAAgIDAQAAAAAAAAAAAAAAAAECAwUGBwT/xAAYAQADAQEAAAAAAAAAAAAAAAAAAgMBBP/aAAwDAQACEAMQAAAA53JGXYmCJVGWCmbBWRwrVi1FKDCydG0TrhobRn4W0jH9j51VtYLvNXjsjFaJoEltWqZWdvV0flG183T0LC60MmsYrNY28fMhUimGq5gNkawhXYdcBDy3BdPIgdP/xAAoEAACAQMDAwQCAwAAAAAAAAABAgMABBEFITEQElEGEyBxFDIzYbH/2gAIAQEAAT8AC1t8NhQ3o5IFFSOax0IomhuemK4Gei81jriiOoqJHllVEGSTX4M5mMbqQaksZoXCuKi0yZoyQnFTAJKykcGi1Ams7c7H4ZNaBBGhkuZeApIPgCrTUbWed5rnESrU2lLdWsKIFySHD1penew8xIXs4Tyw816nszb3/wDGFylPbukCTNsGbA+Q3NXsiWemw2qsPdlALf0laWY2lKugfwCKguGkRD2j9cYB4qyZo9OQykR9oIyd8AHavVVpDNBDPIdkOCvmtXkLXXZjCooCr8D0zURjnt3BXMwUBT9VaziJycb1YanDDbP708fnABJq5vJ7azs7eAlGmUyOV8seBV7fMtoI5pGlJBG7gH73q6hsy/vJclyXU+2wGfo4q5jCMpAwGXPyR2jIYGgqXA7wO18ZJ81bw/k3EUAOO47k09wbi4Y4wkWY4x9cmry5aed2PA2UeAK7jip3LQW+fB/3r//EACIRAAIBAwMFAQAAAAAAAAAAAAECAAMRMRAgIQQSE2Fxgf/aAAgBAgEBPwDfUfsQtDXdWAZYjMSLjg4gsdai3KE4BnUI17i88l1UAZ4H5EIAVdhJAf0JRUA4wohyv3T/xAAhEQACAQQCAgMAAAAAAAAAAAAAAQIDERJBECEiQjFRgf/aAAgBAwEBPwBWXwdj6I9jQ4iZDzkkKjTfsVXStJUvW36NyTMuKUrZLbRSlBxs7EYLNzy29fZVi1Jt8olok3gjT4//2Q==",
  },
];

const motionOk = "(prefers-reduced-motion: no-preference)";
// The portrait videos are 3:4. On a screen that shape or taller, the video is
// fitted to the screen's height, so nothing outside that middle part shows.
const tallScreen = "(max-aspect-ratio: 3/4)";
const portraitAv1Codec = "av01.0.04M.08";
const description = "Danish Power Thrash Metal quartet from Copenhagen";
const shareImage = "https://exelerate.dk/opengraph-image.jpg";

/** The HTML shell around the page: head tags, background video, analytics. */
export const backgroundCount = backgrounds.length;

export function Document({
  backgroundIndex,
  children,
}: {
  /** Which background video and still to use. */
  backgroundIndex: number;
  children: ReactNode;
}) {
  const background = backgrounds[backgroundIndex];

  return (
    <html lang="en" style={{ minHeight: "100vh" }}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Exelerate</title>
        <meta name="description" content={description} />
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
        <link rel="icon" href={assets.favicon} sizes="96x96" type="image/png" />
        <link rel="apple-touch-icon" href={assets.touchIcon} />
        <meta property="og:title" content="Exelerate" />
        <meta property="og:description" content={description} />
        <meta property="og:url" content="https://exelerate.dk" />
        <meta property="og:site_name" content="Exelerate" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content={shareImage} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Exelerate" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Exelerate" />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={shareImage} />
        <meta name="twitter:image:alt" content="Exelerate" />
        {/* The font is inside the stylesheet below as this same data: URL. Chrome
            only has an embedded font ready for its first frame if it is preloaded
            too; without this it draws one frame in the fallback font first. The
            repeat costs next to nothing once the page is compressed. */}
        <link
          rel="preload"
          href={assets.fontInline}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        {/* React adds the preload for the logo itself (it has fetchPriority="high"). */}
        {/* The whole stylesheet, inlined by the build: no extra request. */}
        <style dangerouslySetInnerHTML={{ __html: assets.css }} />
      </head>
      <body
        style={{
          padding: "16px",
          minHeight: "100vh",
        }}
      >
        {/* The background, pinned to the screen: first the tiny placeholder,
            then the still (the poster), then the video once it plays. The still
            lives here and not on <body> because iPhones do not support a pinned
            background on a scrolling element: they stretch the picture over the
            whole length of the page, which is slow and glitchy to scroll. */}
        <video
          // Decoration only: keep it away from screen readers.
          aria-hidden="true"
          poster={background.image}
          style={{
            width: "100%",
            height: "100%",
            position: "fixed",
            top: 0,
            left: 0,
            zIndex: -1,
            objectFit: "cover",
            background: `url('data:image/jpeg;base64,${background.placeholder}') center / cover no-repeat`,
          }}
          autoPlay
          loop
          muted
          playsInline
        >
          {/* The browser takes the first source it can use. Tall screens (phones)
              get the smaller portrait cut. AV1 is roughly half the size; browsers
              without it fall back to H.264. Visitors who have asked their device
              for reduced motion get none: they see the still behind the video
              and download no video at all. */}
          <source
            src={background.portraitAv1}
            type={`video/mp4; codecs="${portraitAv1Codec}"`}
            media={`${motionOk} and ${tallScreen}`}
          />
          <source
            src={background.portraitH264}
            type="video/mp4"
            media={`${motionOk} and ${tallScreen}`}
          />
          <source
            src={background.av1}
            type={`video/mp4; codecs="${background.av1Codec}"`}
            media={motionOk}
          />
          <source src={background.h264} type="video/mp4" media={motionOk} />
        </video>
        <main>{children}</main>
        {/* Vercel Web Analytics. */}
        <script defer src="/_vercel/insights/script.js" />
      </body>
    </html>
  );
}
