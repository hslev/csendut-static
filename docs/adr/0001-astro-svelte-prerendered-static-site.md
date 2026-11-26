# Astro with Svelte islands, prerendered to static HTML

The site is a single scroll-driven page with a three.js scene behind real HTML text. We use Astro 7 (static output, built on Vite) for prerendering and locale routing, Svelte 5 only for the few interactive islands, and Bun as package manager and runner. The Hungarian copy must exist as HTML for search engines and for visitors without WebGL or JS, and Astro gives that without a hand-written prerender step.

## Considered Options

- **Vite plus a custom prerender plugin, vanilla TypeScript UI.** Fewer dependencies, but we would own the prerender and locale-routing code.
- **React 19 or Solid 2 for the UI.** Heavier or less supported in Astro for a page that is mostly static text.
- **Astro's own Bun adapter or SSR.** Not needed: output is static files.

## Consequences

- Astro declares Node >= 22.23.4. It builds and serves under `bunx --bun astro` here, but Node is not installed on this machine, so fall back to installing Node if a Bun-specific problem appears.
- `engine/`, `scenes/`, `shared/` and `content/` stay framework-free TypeScript so the framework choice only touches `ui/` and `pages/`.
