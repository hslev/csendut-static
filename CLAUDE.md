## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `hslev/csendut-static`, using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Project conventions

Stack: Astro 7 + Svelte 5 islands, three.js, TypeScript, Bun. Read `docs/architecture.md` before adding code.

- Layer import rules (shared, content, engine, scenes, ui, app) are enforced by Biome for `.ts` files and must be followed by hand in `.astro` and `.svelte` files.
- Copy goes only in `src/content/locales/`. Unknown facts use `Todo('label')`, never placeholder strings.
- Verify with `bunx --bun astro check`, `bun run lint` and `bun run build`.
- Use the terms in `GLOSSARY.md` (Station, Path, Visitor, Occasion, Venue).
