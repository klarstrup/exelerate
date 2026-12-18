import { Analytics } from "@vercel/analytics/next";
import { Metadata } from "next";
import { Bebas_Neue } from "next/font/google";
import "./globals.css";
import impendingDoomBgImg from "./impending_doom_bg_cut_720_ffmpeg_24.jpg";
import madnessBgImg from "./the_madness_bg_cut.jpg";

const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  preload: true,
});

export const metadata: Metadata = {
  title: { default: "Exelerate", template: "%s | Exelerate" },
  description: "Danish Power Thrash Metal quartet from Copenhagen",
  metadataBase: new URL("https://exelerate.dk"),
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Exelerate",
    title: "Exelerate",
    description: "Danish Power Thrash Metal quartet from Copenhagen",
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

const backgrounds = [
  {
    bgImg: madnessBgImg,
    bgVidSrc: "/the_madness_bg_cut_ffmpeg_24.mp4",
    bgVidAv1Src: "/the_madness_bg_cut_av1.mp4",
    bgVidAv1Codec: "av01.0.08M.08",
    bgBase64:
      "/9j/2wBDAA4ODg4PDhASEhAXGBYYFyEfHBwfITIkJyQnJDJNMDgwMDgwTURSQz5DUkR6X1VVX3qMdnB2jKqYmKrWy9b/////2wBDAQ4ODg4PDhASEhAXGBYYFyEfHBwfITIkJyQnJDJNMDgwMDgwTURSQz5DUkR6X1VVX3qMdnB2jKqYmKrWy9b/////wgARCAA2AGADASIAAhEBAxEB/8QAGwAAAwEBAQEBAAAAAAAAAAAAAAIEAwEFBgf/xAAXAQADAQAAAAAAAAAAAAAAAAAAAQID/9oADAMBAAIQAxAAAAD82G0sxAkAoZOWRgD2Nw9+h8K66lUbjRbUdLtBuLF1WVR6MS6XZ47rmq49cVPryUT7XhpnnjNGK6BVgq2AySkAxABgABuFCKDOcCD/xAApEAACAgEDAgYBBQAAAAAAAAABAgARAwQhMRBREhMiQWFxMBQgMkKx/9oACAEBAAE/APxVPCYilmAHJMzoEyuouga3/Zi0z5d+B3Mz6UYUDB76DGxmlwq2ZQR4o2iwbmio9yDHdLIC7d7mnF5Us0Lu45JYkmyTGwn23gRf7GjMSYQwJN/cyagFT5Z3BhtjbEkwLXNL/sBsgItn5mm02QHzMrkATWa8OGx4uDy0M0bBDkYoTSNGNkzGgXCCx+Yyq4DAXCKPBgGMIXZvoQuTxsPiKN5iJQhwLozUajLlPqPp7DjoZp2ddPqCOCAp6BTkwgD3URg+JORvxFRn4FwYnIC0DXZhHx40TdrfsDcAs1MbAYioINm7+o9V83AN57wFRhYWbLDa+mDIP0+zbiwRMgYv6jSgVHyWPCuy9URi1AXXML7V4QJw3MsXL/BizPhNoasUZ/IxhRqX0//EAB8RAQADAAEEAwAAAAAAAAAAAAEAAhExAxIhYRAgIv/aAAgBAgEBPwDse3fgFcJarVxlaKy/T7DzOKEemcwtghhDNhlTWXW/Ms/mp6lsaj6m12cvgi/Wqx4ms//EAB0RAQACAgIDAAAAAAAAAAAAAAEAAhARMUEgITD/2gAIAQMBAT8A8A2y1GvM6moOKoe2Ws2dseo8Gd/D/9k=",
  },
  {
    bgImg: impendingDoomBgImg,
    bgVidSrc: "/impending_doom_bg_cut_720_ffmpeg_24.mp4",
    bgVidAv1Src: "/impending_doom_bg_cut_720_av1.mp4",
    bgVidAv1Codec: "av01.0.05M.08",
    bgBase64:
      "/9j/2wBDAA4ODg4PDhASEhAXGBYYFyEfHBwfITIkJyQnJDJNMDgwMDgwTURSQz5DUkR6X1VVX3qMdnB2jKqYmKrWy9b/////2wBDAQ4ODg4PDhASEhAXGBYYFyEfHBwfITIkJyQnJDJNMDgwMDgwTURSQz5DUkR6X1VVX3qMdnB2jKqYmKrWy9b/////wgARCAA2AGADASIAAhEBAxEB/8QAGwAAAgIDAQAAAAAAAAAAAAAAAAECAwUGBwT/xAAYAQADAQEAAAAAAAAAAAAAAAAAAgMBBP/aAAwDAQACEAMQAAAA53JGXYmCJVGWCmbBWRwrVi1FKDCydG0TrhobRn4W0jH9j51VtYLvNXjsjFaJoEltWqZWdvV0flG183T0LC60MmsYrNY28fMhUimGq5gNkawhXYdcBDy3BdPIgdP/xAAoEAACAQMDAwQCAwAAAAAAAAABAgMABBEFITEQElEGEyBxFDIzYbH/2gAIAQEAAT8AC1t8NhQ3o5IFFSOax0IomhuemK4Gei81jriiOoqJHllVEGSTX4M5mMbqQaksZoXCuKi0yZoyQnFTAJKykcGi1Ams7c7H4ZNaBBGhkuZeApIPgCrTUbWed5rnESrU2lLdWsKIFySHD1penew8xIXs4Tyw816nszb3/wDGFylPbukCTNsGbA+Q3NXsiWemw2qsPdlALf0laWY2lKugfwCKguGkRD2j9cYB4qyZo9OQykR9oIyd8AHavVVpDNBDPIdkOCvmtXkLXXZjCooCr8D0zURjnt3BXMwUBT9VaziJycb1YanDDbP708fnABJq5vJ7azs7eAlGmUyOV8seBV7fMtoI5pGlJBG7gH73q6hsy/vJclyXU+2wGfo4q5jCMpAwGXPyR2jIYGgqXA7wO18ZJ81bw/k3EUAOO47k09wbi4Y4wkWY4x9cmry5aed2PA2UeAK7jip3LQW+fB/3r//EACIRAAIBAwMFAQAAAAAAAAAAAAECAAMRMRAgIQQSE2Fxgf/aAAgBAgEBPwDfUfsQtDXdWAZYjMSLjg4gsdai3KE4BnUI17i88l1UAZ4H5EIAVdhJAf0JRUA4wohyv3T/xAAhEQACAQQCAgMAAAAAAAAAAAAAAQIDERJBECEiQjFRgf/aAAgBAwEBPwBWXwdj6I9jQ4iZDzkkKjTfsVXStJUvW36NyTMuKUrZLbRSlBxs7EYLNzy29fZVi1Jt8olok3gjT4//2Q==",
  },
];
function shuffleArray(array: unknown[]) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}
shuffleArray(backgrounds);

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [background] = backgrounds;

  return (
    <html
      lang="en"
      itemScope
      itemType="http://schema.org/Organization"
      style={{ minHeight: "100vh" }}
    >
      <head>
        <meta itemProp="name" content="Exelerate" />
        <meta name="author" content="Io Klarstrup" />
        <meta name="author" content="Stefan Jensen" />
        <meta name="author" content="Stig Eilsøe-Madsen" />
        <meta name="author" content="Mads Nikolai Sørensen" />
        <meta name="author" content="Exelerate" />
      </head>
      <body
        className={bebasNeue.className}
        style={{
          margin: 0,
          padding: "16px",
          minHeight: "100vh",
          backgroundImage: `url('${background.bgImg.src}'), url('data:image/jpeg;base64,${background.bgBase64}')`,
          backgroundSize: "cover",
          backgroundPosition: "center center",
          backgroundRepeat: "no-repeat",
          backgroundAttachment: "fixed",
          //          animation: "blurIn 666ms forwards ease-out",
        }}
      >
        <video
          style={{
            width: "100%",
            height: "100%",
            position: "fixed",
            top: 0,
            left: 0,
            zIndex: -1,
            objectFit: "cover",
          }}
          autoPlay
          loop
          muted
          playsInline
        >
          {/* AV1 is roughly half the size; browsers without it fall back to H.264. */}
          <source
            src={background.bgVidAv1Src}
            type={`video/mp4; codecs="${background.bgVidAv1Codec}"`}
          />
          <source src={background.bgVidSrc} type="video/mp4" />
        </video>
        {children}
        <div hidden>
          <div itemProp="brand">Power Thrash Metal</div>
          <div itemProp="member" itemScope itemType="http://schema.org/Person">
            <span itemProp="name">Stefan Jensen</span>
            <span itemProp="jobTitle">Singer</span>
            <span itemProp="jobTitle">Rhythm Guitarist</span>
          </div>
          <div itemProp="member" itemScope itemType="http://schema.org/Person">
            <span itemProp="name">Io Klarstrup</span>
            <span itemProp="jobTitle">Bass Guitarist</span>
          </div>
          <div itemProp="member" itemScope itemType="http://schema.org/Person">
            <span itemProp="name">Mads Nikolai Sørensen</span>
            <span itemProp="jobTitle">Lead Guitarist</span>
          </div>
          <div itemProp="member" itemScope itemType="http://schema.org/Person">
            <span itemProp="name">Stig Eilsøe-Madsen</span>
            <span itemProp="jobTitle">Drummer</span>
          </div>
        </div>
        <Analytics />
      </body>
    </html>
  );
}
