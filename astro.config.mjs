import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

import remarkCodeBlocks from "./src/lib/remark-code-blocks.mjs";

const site = process.env.SITE_URL ?? "https://ben-stokoe-portfolio.benstokoe.workers.dev";

const publishCutoff = new Date().toISOString().slice(0, 10);

export default defineConfig({
  site,
  adapter: cloudflare({ imageService: "compile" }),
  session: false,
  vite: { define: { __PUBLISH_CUTOFF__: JSON.stringify(publishCutoff) } },
  markdown: {
    syntaxHighlight: false,
    smartypants: false,
    remarkPlugins: [remarkCodeBlocks],
  },
});
