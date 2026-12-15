import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

import remarkCodeBlocks from "./src/lib/remark-code-blocks.mjs";

export default defineConfig({
  adapter: cloudflare({ imageService: "compile" }),
  session: false,
  markdown: {
    syntaxHighlight: false,
    smartypants: false,
    remarkPlugins: [remarkCodeBlocks],
  },
});
