import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

import rehypeImagePriority from "./src/lib/rehype-image-priority.mjs";
import remarkCodeBlocks from "./src/lib/remark-code-blocks.mjs";

/*
 * `site` drives canonicals, og:url, JSON-LD, robots.txt and the sitemap. Production
 * builds without SITE_URL use the apex domain so git-triggered builds match the
 * live site; SITE_URL still overrides it for previews and warns when it points
 * elsewhere. REQUIRE_SITE_URL=1 also warns and fails on a non-production origin.
 */
const PRODUCTION_SITE = "https://benstokoe.co.uk";

const envSite = process.env.SITE_URL?.trim();
const site = envSite || PRODUCTION_SITE;
const overriddenElsewhere = Boolean(envSite) && envSite !== PRODUCTION_SITE;
const requireSiteUrl = process.env.REQUIRE_SITE_URL === "1";

// Editor-time date in London, so a post dated today publishes on any build that day.
const publishCutoff = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(
  new Date(),
);

const isBuild = process.argv.some((argument) => argument === "build" || argument === "generate");

if (isBuild && (overriddenElsewhere || requireSiteUrl)) {
  if (requireSiteUrl && site !== PRODUCTION_SITE) {
    throw new Error(
      `SITE_URL is ${site}, not the production origin ${PRODUCTION_SITE}. ` +
        "Canonicals, og:url, JSON-LD and robots.txt would point at the wrong host.",
    );
  }

  console.warn(
    [
      "",
      "!".repeat(78),
      `! astro.config.mjs: site is ${site}, not ${PRODUCTION_SITE}.`,
      "! Canonicals, og:url, JSON-LD, robots.txt and sitemap.xml use this origin.",
      "! Unset SITE_URL in production, or clear REQUIRE_SITE_URL.",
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
