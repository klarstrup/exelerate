// Builds the site without a framework, into Vercel's Build Output format:
//   .vercel/output/static/                 public files + hashed assets
//   .vercel/output/functions/page.func/    the function that renders "/"
//   .vercel/output/config.json             redirects, rewrites, cache headers
// Run with `bun run build`; preview the result with `bun run start`.
import { createHash } from "node:crypto";
import { rmSync } from "node:fs";
import { cp, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import tailwind from "@tailwindcss/postcss";
import postcss from "postcss";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
// Everything is written to a scratch folder and moved into place at the very
// end. Two builds at once (say `bun run dev` rebuilding while `bun run ci` runs)
// then cannot delete each other's files, and a failed build leaves the previous
// output alone.
const finalOut = new URL(".vercel/output/", root);
const out = new URL(`.vercel/output-building-${process.pid}/`, root);
process.on("exit", () => rmSync(out, { recursive: true, force: true }));
const staticDir = new URL("static/", out);
const functionDir = new URL("functions/page.func/", out);

await rm(out, { recursive: true, force: true });
await mkdir(new URL("assets/", staticDir), { recursive: true });
await cp(new URL("public/", root), staticDir, { recursive: true });

/** Writes a file to /assets with a content hash in its name; returns its URL. */
async function asset(name: string, extension: string, data: Uint8Array) {
  const hash = createHash("sha256").update(data).digest("hex").slice(0, 10);
  const path = `assets/${name}.${hash}.${extension}`;
  await writeFile(new URL(path, staticDir), data);
  return `/${path}`;
}
const source = (path: string) => readFile(new URL(`lib/${path}`, root));

/**
 * Resizes an image to AVIF at several widths. The browser picks one from
 * `srcSet` using `sizes`, the width the image is displayed at.
 */
async function responsive(file: string, name: string, widths: number[], sizes: string) {
  const input = await source(file);
  const { width = 0, height = 0 } = await sharp(input).metadata();
  const urls = await Promise.all(
    widths.map(async (w) =>
      asset(`${name}-${w}`, "avif", await sharp(input).resize(w).avif({ quality: 60, effort: 6 }).toBuffer()),
    ),
  );
  return {
    src: urls.at(-1)!,
    srcSet: urls.map((url, i) => `${url} ${widths[i]}w`).join(", "),
    sizes,
    width,
    height,
  };
}

const hashed = (file: string, name: string, extension: string) =>
  source(file).then((data) => asset(name, extension, data));
/** A square PNG icon cut from the 512px original in public/icon.png. */
const icon = async (size: number) =>
  asset(
    `icon-${size}`,
    "png",
    await sharp(new URL("public/icon.png", root).pathname)
      .resize(size, size)
      .png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 })
      .toBuffer(),
  );

const [logo, ftvLogo, fontLatin, fontLatinExt, favicon, touchIcon] =
  await Promise.all([
    // Shown 35vh tall, which makes it 27.2vh wide.
    responsive("logo.png", "logo", [256, 384, 512, 640, 768], "27.2vh"),
    // Shown at most 75px wide (see max-w-[7.5vh] on the image).
    responsive("ftv-logo.png", "ftv-logo", [80, 160, 240], "min(75px, 7.5vh)"),
    hashed("fonts/bebas-neue-latin.woff2", "bebas-neue-latin", "woff2"),
    hashed("fonts/bebas-neue-latin-ext.woff2", "bebas-neue-latin-ext", "woff2"),
    icon(96),
    icon(180),
  ]);
// Each background: a still shown while the video loads, and the video as AV1
// (about half the size) with H.264 for browsers that cannot play it. The
// "portrait" videos are for phones: the middle 3:4 of the picture at 540x720,
// which is all a tall screen shows of it anyway. They were made with:
//   ffmpeg -i <the _ffmpeg_24.mp4 file> -vf "crop=ih*3/4:ih,scale=540:720:flags=lanczos" -an -movflags +faststart
//     -c:v libsvtav1 -preset 4 -crf 22 (The Madness) or 35 (Impending Doom) -g 240 -svtav1-params tune=0
//     -c:v libx264 -preset veryslow -crf 21 (The Madness) or 23 (Impending Doom) -profile:v high -g 240
const [madness, impendingDoom] = await Promise.all(
  [
    ["the-madness", "the_madness_bg_cut.jpg", "the_madness_bg_cut"],
    ["impending-doom", "impending_doom_bg_cut_720_ffmpeg_24.jpg", "impending_doom_bg_cut_720"],
  ].map(async ([name, still, video]) => {
    const [image, av1, h264, portraitAv1, portraitH264] = await Promise.all([
      hashed(still, name, "jpg"),
      hashed(`video/${video}_av1.mp4`, `${name}-av1`, "mp4"),
      hashed(`video/${video}_ffmpeg_24.mp4`, `${name}-h264`, "mp4"),
      hashed(`video/${video}_portrait_av1.mp4`, `${name}-portrait-av1`, "mp4"),
      hashed(`video/${video}_portrait_h264.mp4`, `${name}-portrait-h264`, "mp4"),
    ]);
    return { image, av1, h264, portraitAv1, portraitH264 };
  }),
);

// The main font file goes into the stylesheet itself (which is inlined in the
// page), so the text is in Bebas Neue from the first frame. As a separate file
// it arrived just after the first paint, and the text re-wrapped while being
// read: on a phone the album title lost a line and everything below jumped up.
// The page also preloads this same data: URL (see document.tsx).
const fontLatinInline = `data:font/woff2;base64,${(
  await source("fonts/bebas-neue-latin.woff2")
).toString("base64")}`;

// Tailwind compiles globals.css, scanning the project for the classes in use.
const cssPath = new URL("lib/globals.css", root).pathname;
const { css } = await postcss([tailwind({ optimize: { minify: true } })]).process(
  (await readFile(cssPath, "utf8"))
    .replace("FONT_LATIN_EXT", fontLatinExt)
    .replace("FONT_LATIN", fontLatinInline),
  { from: cssPath },
);
if (css.includes("FONT_LATIN")) {
  throw new Error("globals.css: a FONT_ name was not replaced (is one named in a comment?)");
}
if (!css.includes(fontLatinInline)) {
  throw new Error("The compiled stylesheet no longer holds the font's data: URL as written.");
}

await writeFile(
  new URL("lib/assets.generated.json", root),
  JSON.stringify(
    {
      css,
      logo,
      ftvLogo,
      favicon,
      touchIcon,
      backgrounds: { madness, impendingDoom },
      fontInline: fontLatinInline,
    },
    null,
    1,
  ) + "\n",
);

// /favicon.ico, for the pages without an icon link (the rider) and for apps and
// crawlers that only ever ask for that path. An .ico file can simply wrap a PNG.
const icoImage = await sharp(new URL("public/icon.png", root).pathname)
  .resize(48, 48)
  .png({ compressionLevel: 9 })
  .toBuffer();
const icoHeader = Buffer.alloc(22);
icoHeader.writeUInt16LE(1, 2); // type: icon
icoHeader.writeUInt16LE(1, 4); // one image
icoHeader.writeUInt8(48, 6); // width
icoHeader.writeUInt8(48, 7); // height
icoHeader.writeUInt16LE(1, 10); // colour planes
icoHeader.writeUInt16LE(32, 12); // bits per pixel
icoHeader.writeUInt32LE(icoImage.length, 14);
icoHeader.writeUInt32LE(icoHeader.length, 18); // where the image starts
await writeFile(new URL("favicon.ico", staticDir), Buffer.concat([icoHeader, icoImage]));

// The page for addresses that do not exist (see the "error" route below).
await writeFile(
  new URL("404.html", staticDir),
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Page not found - Exelerate</title>
<link rel="icon" href="${favicon}" sizes="96x96" type="image/png">
<style>
@font-face { font-family: "Bebas Neue"; src: url(${fontLatin}) format("woff2"); font-display: swap; }
body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4vh; background: black; color: #ccc; font-family: "Bebas Neue", Arial, sans-serif; text-align: center; }
img { height: 35vh; width: auto; filter: invert(1); }
h1 { margin: 0; font-size: 3rem; font-weight: 400; line-height: 1; }
a { color: #ffd400; text-decoration: none; font-size: 2.25rem; }
a:hover, a:active { color: #fefa00; }
</style>
</head>
<body>
<img src="${logo.src}" srcset="${logo.srcSet}" sizes="${logo.sizes}" width="${logo.width}" height="${logo.height}" alt="Exelerate">
<h1>This page does not exist</h1>
<a href="/">Go to exelerate.dk</a>
</body>
</html>
`,
);

// On Vercel, refresh the Songkick snapshot so the function's fallback data is
// as fresh as the deploy. If Songkick is unreachable, the committed one is kept.
// (Locally this is skipped so a build does not touch a tracked file.)
if (process.env.VERCEL) {
  const snapshot = Bun.spawnSync(["bun", "scripts/songkick-snapshot.ts"], {
    cwd: root.pathname,
    stdout: "inherit",
    stderr: "inherit",
  });
  if (snapshot.exitCode !== 0) {
    console.warn("Could not refresh the Songkick snapshot; keeping the saved one.");
  }
}

// Bundle the function: React, the page, the CSS and the snapshot in one file.
const bundle = await Bun.build({
  entrypoints: [new URL("lib/handler.ts", root).pathname],
  outdir: functionDir.pathname,
  naming: "index.js",
  target: "node",
  format: "cjs",
  minify: true,
  env: "disable",
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
});
if (!bundle.success) throw new AggregateError(bundle.logs, "Function bundle failed");
const functionFile = new URL("index.js", functionDir);
await writeFile(
  functionFile,
  (await readFile(functionFile, "utf8")) + "\nmodule.exports = module.exports.default;\n",
);
await writeFile(
  new URL(".vc-config.json", functionDir),
  JSON.stringify({
    // Node 26's fetch speaks HTTP/2, so the ~100 Songkick requests of a render share one
    // connection per host. On Node 24 each one opened its own (75 for the band pictures).
    runtime: "nodejs26.x",
    handler: "index.js",
    launcherType: "Nodejs",
    shouldAddHelpers: false,
    maxDuration: 60,
    // Songkick answers from Europe, and most visitors are there too. From the default
    // region (Washington, D.C.) every Songkick request crossed the Atlantic and back.
    regions: ["lhr1"],
  }),
);

// Links from Facebook, Instagram, Google and newsletters arrive with a tracking parameter
// (/?fbclid=...). The CDN counts every such address as a page of its own and would render
// it from scratch each time. The page takes no parameters, so these visitors are sent on
// to "/", which is cached.
const trackingParameters = [
  "fbclid",
  "gclid",
  "srsltid",
  "msclkid",
  "ttclid",
  "twclid",
  "mc_cid",
  "utm_source",
  "utm_medium",
  "utm_campaign",
];

await writeFile(
  new URL("config.json", out),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: "^/tech/?$", status: 307, headers: { Location: "/rider" } },
        { src: "^/tech/iem/?$", status: 307, headers: { Location: "/rider" } },
        ...trackingParameters.map((key) => ({
          src: "^/$",
          has: [{ type: "query", key }],
          status: 307,
          headers: { Location: "/" },
        })),
        {
          // /fonts holds the rider pages' font; its file name carries its version.
          src: "^/(assets|fonts)/.+$",
          headers: { "Cache-Control": "public, max-age=31536000, immutable" },
          continue: true,
        },
        // "/page" is only the function's internal name; send visitors who land on
        // it to the home page. This must stay above the rewrite below: routes are
        // matched against the address the visitor asked for, so "/" itself never
        // hits it.
        { src: "^/page/?$", status: 307, headers: { Location: "/" } },
        { src: "^/$", dest: "/page" },
        { src: "^/rider/?$", dest: "/rider/index.html" },
        { src: "^/tech/no-iem/?$", dest: "/tech/no-iem.html" },
        { handle: "filesystem" },
        // Anything that matched nothing gets the 404 page.
        { handle: "error" },
        { src: "^/.*$", status: 404, dest: "/404.html" },
      ],
    },
    null,
    1,
  ),
);

// Render the page once with the bundled function, so a build that cannot
// produce the page fails here instead of going live.
const page = { status: 0, html: "" };
await createRequire(import.meta.url)(functionFile.pathname)(
  {},
  {
    setHeader() {},
    set statusCode(status: number) {
      page.status = status;
    },
    end(html: string) {
      page.html = html;
    },
  },
);
const reviewCards = page.html.match(/<li[ >]/g)?.length ?? 0;
if (page.status !== 200 || reviewCards < 50 || !page.html.includes('id="playmates"')) {
  throw new Error(
    `Test render failed: status ${page.status}, ${reviewCards} review cards, ${page.html.length} bytes`,
  );
}

const functionKb = (bundle.outputs[0].size / 1024).toFixed(0);
await rm(finalOut, { recursive: true, force: true });
await rename(out, finalOut);

console.log(
  `Test render OK: ${reviewCards} review cards, ${(page.html.length / 1024).toFixed(0)} KB of HTML.`,
);
console.log(`Built .vercel/output (function ${functionKb} KB).`);
