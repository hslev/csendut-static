# Architecture

Single-page, scroll-driven Hungarian site. Real HTML text is prerendered by Astro. A three.js scene sits behind it as an enhancement. See `docs/adr/0001-astro-svelte-prerendered-static-site.md` for the stack decision.

## Layers and allowed imports

```
main -> app -> ui -> content -> shared
          |      \-----------------^
          \--> scenes -> engine -> shared
```

| Layer | Contains | May import |
|---|---|---|
| `shared/` | contracts (`DeviceProfile`, `ScrollState`, stores), `state.ts`, breakpoints, seeded RNG, math | nothing |
| `content/` | `schema.ts`, `locales/<lang>.ts`, `todo.ts`, `format.ts` | `shared` |
| `engine/` | renderer, loop, quality budgets, quality governor, dispose, `EngineScene` contract | `shared`, `three` |
| `scenes/` | scene implementations, receive `SceneInputs` by injection | `engine`, `shared`, `three` |
| `ui/` | Astro templates and Svelte islands, DOM only | `content`, `shared` (never `three`) |
| `app/` | device profile, scroll tracker, bootstrap, fallback | everything |

Biome enforces these with `noRestrictedImports` for TypeScript files. `.astro` and `.svelte` files are not covered by Biome here, so keep `ui/` free of `three` and `@engine`/`@scenes`/`@app` imports by hand.

## Device profile and render quality

`app/device-profile.ts` writes the `DeviceProfile` store in `shared/state.ts` from media queries only (viewport class, touch or pointer, reduced motion, WebGL available). Layout is CSS at the breakpoints in `shared/breakpoints.ts` (keep `styles/layout.css` in sync). Behavior in islands reads the store.

Render quality is separate. The scene starts at the middle tier and `engine/quality-governor.ts` moves it from the scene's own measured frame time: quick to step down, slow to step up, and never back to a tier that proved too slow. The tier lives in the `qualityTier` store and `engine/quality.ts` maps it to a budget. No hardware information is read, and nothing is stored or sent, so no consent dialog is needed.

## Content and languages

All copy lives in `content/locales/<lang>.ts` and must satisfy `SiteContent`. To add a language: add the file, register it in `content/index.ts`, add a page under `src/pages/`. Unknown facts use `Todo('label')`. `bun run build:release` fails while any remain.

## Scroll, calendar and metadata

- `app/scroll-tracker.ts` publishes `ScrollState`. Once the visitor passes the opening view (`passedHero`), the section rail (`ui/islands/SectionRail.svelte`, the only navigation) appears and stays, including when the visitor scrolls back up. Its seven stops are the page sections listed in `content.nav`: hover or focus slides a title in, and on phones a tap opens all titles, or press, slide to a title and let go to choose it (touches that start on the menu never page or scroll).
- Calendar files are static endpoints (`pages/naptar/[slug].ics.ts`) built from the content by `content/calendar.ts`. Event structured data comes from `content/structured-data.ts`.
- Set `SITE_URL` (the live address) for the canonical link, Open Graph and Twitter tags. Without it they are left out, and `bun run build:release` fails.
- Every push to `main` deploys to Netlify (`.github/workflows/deploy-netlify.yml`), which sets `SITE_URL` to `https://csendut.hu` and publishes `dist/` with the Netlify CLI (secrets `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID`). The domain is set in Netlify, with DNS at the registrar: an A record `75.2.60.5` for `csendut.hu` and a CNAME for `www` to the site's `netlify.app` address. The Netlify project must stay public (Visitor access), or visitors see a login page. Keep `base` unset: the site uses root paths, so it must be served from the domain's root. `tools/setup-netlify.sh` repeats the one-time account, site and secret setup.

- Every section is one full-screen page. CSS scroll snapping (`base.css`) provides the baseline, and `app/section-pager.ts` makes one wheel gesture, swipe or key press move exactly one section. A section taller than the screen scrolls normally until its edge, and only a new gesture that starts at the edge moves on (the one that scrolled there does not), with a slightly longer swipe on touch. The journey `progress` steps once per section, and the scene eases to each step.

- The privacy notice (`pages/adatvedelem.astro`, path in `content/routes.ts`, copy in `content.privacy`) is linked from the footer. It is a plain reading page: `Document` with `backdrop="dust"` draws only the drifting dust on a 2D canvas (`scenes/dust`, started by `app/bootstrap-dust.ts`), so three.js is never loaded there. Keep the notice true to what the site does: if a request, a cookie or a third-party service is ever added, update the notice and its `updated` date first.

- The venue map is an SVG drawn from OpenStreetMap data by `bun tools/build-venue-map.ts` into `src/ui/assets/venue-map.svg`, then inlined, so the page makes no map request. Re-run the script to refresh the data. The page must keep the OpenStreetMap credit.

## Commands

- `bun run dev`, `bun run build`, `bun run preview`
- `bun run check` (Astro type check), `bun run lint`, `bun run format`
- `bun run check:content` and `bun run build:release` (fail on unresolved `Todo` markers)
- Under Bun, run the Astro CLI as `bunx --bun astro ...` if a plain script misbehaves.
