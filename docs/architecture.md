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
| `engine/` | renderer, loop, quality budgets, dispose, `EngineScene` contract | `shared`, `three` |
| `scenes/` | scene implementations, receive `SceneInputs` by injection | `engine`, `shared`, `three` |
| `ui/` | Astro templates and Svelte islands, DOM only | `content`, `shared` (never `three`) |
| `app/` | device profile, scroll tracker, bootstrap, fallback | everything |

Biome enforces these with `noRestrictedImports` for TypeScript files. `.astro` and `.svelte` files are not covered by Biome here, so keep `ui/` free of `three` and `@engine`/`@scenes`/`@app` imports by hand.

## One device decision

`app/device-profile.ts` writes the `DeviceProfile` store in `shared/state.ts`. Layout is CSS at the breakpoints in `shared/breakpoints.ts` (keep `styles/layout.css` in sync). Behavior in islands and scene quality (`engine/quality.ts`) read the store.

## Content and languages

All copy lives in `content/locales/<lang>.ts` and must satisfy `SiteContent`. To add a language: add the file, register it in `content/index.ts`, add a page under `src/pages/`. Unknown facts use `Todo('label')`. `bun run build:release` fails while any remain.

## Commands

- `bun run dev`, `bun run build`, `bun run preview`
- `bun run check` (Astro type check), `bun run lint`, `bun run format`
- `bun run check:content` and `bun run build:release` (fail on unresolved `Todo` markers)
- Under Bun, run the Astro CLI as `bunx --bun astro ...` if a plain script misbehaves.
