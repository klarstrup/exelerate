# exelerate.dk

The website of the band Exelerate. One page, no framework, no client-side JavaScript.

## How it works

- `lib/page.tsx` and `lib/document.tsx` are React components that are only ever rendered to an HTML string.
- `lib/handler.ts` is a Vercel Function that renders the page on request. Vercel's CDN caches the result for 200 minutes and keeps serving the old copy while a new one renders.
- Shows, the band list and concert details come from Songkick (`lib/actions.ts`). If Songkick is unreachable, the saved responses in `lib/songkick-snapshot.json` are used and the CDN retries after 10 minutes.
- Reviews live in `lib/reviews.ts`.
- `public/` is served as is (the rider pages, the share image, the icon).

## Commands

| Command | What it does |
| --- | --- |
| `bun run dev` | Builds, serves at http://localhost:3000 and rebuilds when a file changes (refresh the browser yourself) |
| `bun run build` | Compiles Tailwind, resizes images, hashes assets, bundles the function into `.vercel/output` and test-renders the page |
| `bun run start` | Serves the built site at http://localhost:3000 |
| `bun run ci` | Build, type check (`bun check`) and lint (`oxlint`) |
| `bun run snapshot` | Refreshes `lib/songkick-snapshot.json` from Songkick |

`SONGKICK_APIKEY` must be set in `.env.local` locally, and in Vercel and GitHub Actions.

## Deploying

Vercel runs `bun run build` and deploys `.vercel/output` (Vercel's Build Output format, written by `scripts/build.ts`). Pushing to `main` deploys to production.
