import type { AppProps } from "next/app";
import { Bebas_Neue } from "next/font/google";
import Head from "next/head";
import "../lib/globals.css";

const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  preload: true,
});

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* next/font cannot put its class on <body> from here, so set the family directly. */}
        <style>{`html body{font-family:${bebasNeue.style.fontFamily};font-weight:400;font-style:normal}`}</style>
      </Head>
      <Component {...pageProps} />
    </>
  );
}
