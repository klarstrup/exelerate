// Builds the site without a framework, into Vercel's Build Output format:
//   .vercel/output/static/                 public files + hashed assets
//   .vercel/output/functions/page.func/    the function that renders "/"
//   .vercel/output/config.json             redirects, rewrites, cache headers
// Run with `bun run build`; preview the result with `bun run start`.
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import tailwind from "@tailwindcss/postcss";
import postcss from "postcss";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const out = new URL(".vercel/output/", root);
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
// (about half the size) with H.264 for browsers that cannot play it.
const [madness, impendingDoom] = await Promise.all(
  [
    ["the-madness", "the_madness_bg_cut.jpg", "the_madness_bg_cut"],
    ["impending-doom", "impending_doom_bg_cut_720_ffmpeg_24.jpg", "impending_doom_bg_cut_720"],
  ].map(async ([name, still, video]) => {
    const [image, av1, h264] = await Promise.all([
      hashed(still, name, "jpg"),
      hashed(`video/${video}_av1.mp4`, `${name}-av1`, "mp4"),
      hashed(`video/${video}_ffmpeg_24.mp4`, `${name}-h264`, "mp4"),
    ]);
    return { image, av1, h264 };
  }),
);

// Tailwind compiles globals.css, scanning the project for the classes in use.
const cssPath = new URL("lib/globals.css", root).pathname;
const { css } = await postcss([tailwind({ optimize: { minify: true } })]).process(
  (await readFile(cssPath, "utf8"))
    .replace("FONT_LATIN_EXT", fontLatinExt)
    .replace("FONT_LATIN", fontLatin),
  { from: cssPath },
);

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
      fontPreload: fontLatin,
    },
    null,
    1,
  ) + "\n",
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
    runtime: "nodejs24.x",
    handler: "index.js",
    launcherType: "Nodejs",
    shouldAddHelpers: false,
    maxDuration: 60,
  }),
);

await writeFile(
  new URL("config.json", out),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: "^/tech/?$", status: 307, headers: { Location: "/rider" } },
        { src: "^/tech/iem/?$", status: 307, headers: { Location: "/rider" } },
        {
          src: "^/assets/.+$",
          headers: { "Cache-Control": "public, max-age=31536000, immutable" },
          continue: true,
        },
        { src: "^/$", dest: "/page" },
        { src: "^/rider/?$", dest: "/rider/index.html" },
        { src: "^/tech/no-iem/?$", dest: "/tech/no-iem.html" },
        { handle: "filesystem" },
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

console.log(
  `Test render OK: ${reviewCards} review cards, ${(page.html.length / 1024).toFixed(0)} KB of HTML.`,
);
console.log(`Built .vercel/output (function ${(bundle.outputs[0].size / 1024).toFixed(0)} KB).`);
