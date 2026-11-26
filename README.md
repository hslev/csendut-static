# csendut-static

Website for Csendút, an advent walk in Budaörs. Hungarian, static, with a three.js scene.

Stack: Astro 7, Svelte 5 islands, three.js, TypeScript, Bun. Details in `docs/architecture.md`.

```
bun install
bun run dev        # http://localhost:4321
bun run build      # static output in dist/
bun run build:release   # also fails while content has unresolved Todo markers
```

`reference/prototype.html` is the original single-file prototype. It is a reference only and is not part of the build.
