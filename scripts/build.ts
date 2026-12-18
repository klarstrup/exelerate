// Builds the site without a framework, into Vercel's Build Output format:
//   .vercel/output/static/                 public files + hashed assets
//   .vercel/output/functions/page.func/    the function that renders "/"
//   .vercel/output/config.json             redirects, rewrites, cache headers
// Run with `bun run build`; preview the result with `bun run start`.
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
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

/** Resizes an image to WebP at 1x and 2x widths. */
async function responsive(file: string, name: string, widths: [number, number]) {
  const input = await source(file);
  const { width = 0, height = 0 } = await sharp(input).metadata();
  const [small, large] = await Promise.all(
    widths.map(async (w) =>
      asset(`${name}-${w}`, "webp", await sharp(input).resize(w).webp({ quality: 75 }).toBuffer()),
    ),
  );
  return { src: large, srcSet: `${small} 1x, ${large} 2x`, width, height };
}

const [logo, ftvLogo, madness, impendingDoom, fontLatin, fontLatinExt] =
  await Promise.all([
    responsive("logo.png", "logo", [384, 640]),
    responsive("ftv-logo.png", "ftv-logo", [96, 256]),
    source("the_madness_bg_cut.jpg").then((data) => asset("the-madness", "jpg", data)),
    source("impending_doom_bg_cut_720_ffmpeg_24.jpg").then((data) => asset("impending-doom", "jpg", data)),
    source("fonts/bebas-neue-latin.woff2").then((data) => asset("bebas-neue-latin", "woff2", data)),
    source("fonts/bebas-neue-latin-ext.woff2").then((data) => asset("bebas-neue-latin-ext", "woff2", data)),
  ]);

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
    { css, logo, ftvLogo, backgrounds: { madness, impendingDoom }, fontPreload: fontLatin },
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

console.log(`Built .vercel/output (function ${(bundle.outputs[0].size / 1024).toFixed(0)} KB).`);
