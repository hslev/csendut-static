import svelte from "@astrojs/svelte";
import { defineConfig } from "astro/config";

// `site` is the live address, set with SITE_URL (for example https://csendut.example). Without it
// the canonical link and the absolute link-preview tags are left out. `base` stays unset.
export default defineConfig({
  site: process.env.SITE_URL,
  output: "static",
  integrations: [svelte()],
  vite: {
    // Allow `import frag from "./x.frag.glsl?raw"` for shaders.
    assetsInclude: ["**/*.glsl"],
  },
});
