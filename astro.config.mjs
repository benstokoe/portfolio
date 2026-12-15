import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

import remarkCodeBlocks from "./src/lib/remark-code-blocks.mjs";

const site = process.env.SITE_URL ?? "https://ben-stokoe-portfolio.benstokoe.workers.dev";

export default defineConfig({
  site,
  adapter: cloudflare({ imageService: "compile" }),
  session: false,
  markdown: {
    syntaxHighlight: false,
    smartypants: false,
    remarkPlugins: [remarkCodeBlocks],
  },
});
