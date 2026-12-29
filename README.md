# exelerate.dk

The website of the band Exelerate. One page, no framework, no client-side JavaScript.

## How it works

- `lib/page.tsx` and `lib/document.tsx` are React components that are only ever rendered to an HTML string.
- `lib/handler.ts` is a Vercel Function that renders the page on request. It runs in London (`lhr1`), near Songkick's servers. Vercel's CDN caches the result for 200 minutes and keeps serving the old copy while a new one renders, but never past midnight in Copenhagen, because the page counts the days to the next show. If a render fails, the CDN serves the last good page for up to a day instead of an error.
- Shows, the band list and concert details come from Songkick (`lib/actions.ts`). If Songkick is unreachable, the saved responses in `lib/songkick-snapshot.json` are used and the CDN retries after 10 minutes. The function keeps Songkick's answers in memory for five minutes (`lib/render.tsx`), so a burst of visitors whose links carry a tracking parameter (`/?fbclid=…`, which the CDN caches separately) shares one round of requests.
- The show logic (`lib/shows.ts`, `ticket-link.ts`, `event-schema.ts`, `dates.ts` and their tests) is shared with the vulvatorious.live repo: keep the two copies the same, apart from how `shows.ts` loads from Songkick.
- Reviews live in `lib/reviews.ts`.
- `public/` is served as is (the rider pages and their font, the share image, the icon).
- The build also writes `/favicon.ico` and the "page not found" page (`scripts/build.ts`).

## Common edits

- **Add a review:** add an entry at the "New reviews go here" marker in `lib/reviews.ts`. `lang` is the language of the quote (`"en"`, `"da"`, `"de"`, ...). A score makes the card wider and the quote larger.
- **Add a friend band we have not played with:** add a `getArtistById(<Songkick artist id>)` line at the top of `getBandsWeHavePlayedWith()` in `lib/actions.ts`. Bands from our Songkick gig history appear on their own.
- **Fix a band's link, play count or last-played date:** add it to `bandMetaData` in `lib/actions.ts`.
- **Band pictures:** nothing to do. Each render asks Songkick's image server whether a band has a picture; bands without one get a text tile.

## Commands

| Command | What it does |
| --- | --- |
| `bun run dev` | Builds, serves at http://localhost:3000 and rebuilds when a file changes (refresh the browser yourself) |
| `bun run build` | Compiles Tailwind, resizes images, hashes assets, bundles the function into `.vercel/output` and test-renders the page |
| `bun run start` | Serves the built site at http://localhost:3000 |
| `bun run ci` | Build, type check (`bun check`), lint (`oxlint`) and tests (`bun test`) |
| `bun run snapshot` | Refreshes `lib/songkick-snapshot.json` from Songkick |
| `bun run links` | Checks that the review links still work; lists the ones that are gone |

`SONGKICK_APIKEY` must be set in `.env.local` locally, and in Vercel and GitHub Actions.

## Deploying

Vercel runs `bun run build` and deploys `.vercel/output` (Vercel's Build Output format, written by `scripts/build.ts`). Pushing to `main` deploys to production.
