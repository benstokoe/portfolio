import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

import rehypeImagePriority from "./src/lib/rehype-image-priority.mjs";
import remarkCodeBlocks from "./src/lib/remark-code-blocks.mjs";

/*
 * `site` drives canonicals, og:url, JSON-LD and the sitemap, so falling back to
 * workers.dev silently would publish the wrong origin. Local dev keeps the
 * fallback; a build without SITE_URL warns loudly, and fails when
 * REQUIRE_SITE_URL=1 is set (see README).
 */
const FALLBACK_SITE = "https://ben-stokoe-portfolio.benstokoe.workers.dev";

const envSite = process.env.SITE_URL?.trim();
const site = envSite || FALLBACK_SITE;

// Editor-time date in London, so a post dated today publishes on any build that day.
const publishCutoff = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(
  new Date(),
);

const isBuild = process.argv.some((argument) => argument === "build" || argument === "generate");

if (!envSite && isBuild) {
  if (process.env.REQUIRE_SITE_URL === "1") {
    throw new Error(
      "SITE_URL is not set, so canonicals, og:url, JSON-LD and robots.txt would point at " +
        `${FALLBACK_SITE}. Set SITE_URL (Workers Builds: Settings → Build → Variables and secrets).`,
    );
  }

  console.warn(
    [
      "",
      "!".repeat(78),
      "! astro.config.mjs: SITE_URL is not set.",
      `! Canonicals, og:url, JSON-LD and robots.txt will use ${FALLBACK_SITE}.`,
      "! Set SITE_URL for a production build, or REQUIRE_SITE_URL=1 to fail instead.",
      "!".repeat(78),
      "",
    ].join("\n"),
  );
}

export default defineConfig({
  site,
  adapter: cloudflare({ imageService: "compile" }),
  session: false,
  vite: { define: { __PUBLISH_CUTOFF__: JSON.stringify(publishCutoff) } },
  markdown: {
    syntaxHighlight: false,
    smartypants: false,
    remarkPlugins: [remarkCodeBlocks],
    rehypePlugins: [rehypeImagePriority],
  },
});
