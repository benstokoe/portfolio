import vercel from "@astrojs/vercel";
import { defineConfig } from "astro/config";

import remarkCodeBlocks from "./src/lib/remark-code-blocks.mjs";

export default defineConfig({
  adapter: vercel({ webAnalytics: { enabled: false } }),
  markdown: {
    syntaxHighlight: false,
    smartypants: false,
    remarkPlugins: [remarkCodeBlocks],
  },
});
