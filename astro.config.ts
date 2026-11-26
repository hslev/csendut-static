import svelte from "@astrojs/svelte";
import { defineConfig } from "astro/config";

// `site` and `base` are intentionally unset until the hosting target is decided.
export default defineConfig({
  output: "static",
  integrations: [svelte()],
  vite: {
    // Allow `import frag from "./x.frag.glsl?raw"` for shaders.
    assetsInclude: ["**/*.glsl"],
  },
});
