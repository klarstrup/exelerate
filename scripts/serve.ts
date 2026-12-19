// Local preview of the built site (`bun run start`), standing in for Vercel:
// serves .vercel/output/static and runs the bundled function for "/".
// With --watch (`bun run dev`) it rebuilds whenever a file in lib/, public/ or
// scripts/ changes; refresh the browser to see the result.
import { watch } from "node:fs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname } from "node:path";

const out = new URL("../.vercel/output/", import.meta.url);
const require = createRequire(import.meta.url);
const functionPath = new URL("functions/page.func/index.js", out).pathname;
const build = () =>
  Bun.spawnSync(["bun", "scripts/build.ts"], {
    cwd: new URL("../", import.meta.url).pathname,
    stdout: "inherit",
    stderr: "inherit",
  });

if (process.argv.includes("--watch")) {
  // Copying public/ during a build makes the watcher report those files as
  // changed, so events are ignored until shortly after each build.
  let quietUntil = 0;
  const rebuild = () => {
    build();
    delete require.cache[functionPath];
    quietUntil = Date.now() + 500;
  };
  rebuild();
  let pending: ReturnType<typeof setTimeout> | undefined;
  for (const directory of ["lib", "public", "scripts"]) {
    watch(new URL(`../${directory}/`, import.meta.url), { recursive: true }, (_, file) => {
      // The build writes assets.generated.json itself.
      if (file === "assets.generated.json" || Date.now() < quietUntil) return;
      clearTimeout(pending);
      pending = setTimeout(rebuild, 100);
    });
  }
}
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
};
const rewrites: Record<string, string> = {
  "/rider": "/rider/index.html",
  "/tech/no-iem": "/tech/no-iem.html",
};
const redirects: Record<string, string> = {
  "/tech": "/rider",
  "/tech/iem": "/rider",
  "/page": "/",
};

const port = Number(process.env.PORT ?? 3000);
createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url ?? "/", "http://x").pathname);
  if (path === "/") return require(functionPath)(request, response);
  if (redirects[path]) {
    return response.writeHead(307, { Location: redirects[path] }).end();
  }
  try {
    const file = rewrites[path] ?? path;
    if (file.includes("..")) throw new Error("bad path");
    const data = await readFile(new URL(`static${file}`, out));
    const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? "");
    if (range) {
      // Browsers need byte ranges to play video.
      const start = Number(range[1]);
      const end = range[2] ? Number(range[2]) : data.length - 1;
      return response
        .writeHead(206, {
          "Content-Type": types[extname(file)] ?? "application/octet-stream",
          "Content-Range": `bytes ${start}-${end}/${data.length}`,
          "Accept-Ranges": "bytes",
        })
        .end(data.subarray(start, end + 1));
    }
    response
      .writeHead(200, {
        "Content-Type": types[extname(file)] ?? "application/octet-stream",
        "Accept-Ranges": "bytes",
      })
      .end(data);
  } catch {
    const notFound = await readFile(new URL("static/404.html", out));
    response.writeHead(404, { "Content-Type": types[".html"] }).end(notFound);
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
