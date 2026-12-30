import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

import rehypeImagePriority from "./src/lib/rehype-image-priority.mjs";
import remarkCodeBlocks from "./src/lib/remark-code-blocks.mjs";
import remarkFigures from "./src/lib/remark-figures.mjs";

const INLINE_SCRIPT = /<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
const CSP_META = /<meta http-equiv="content-security-policy" content="([^"]*)"/i;

/*
 * Astro's built-in CSP hashes its own bundled scripts, but not inline scripts
 * authored in components (the theme init, motion fallback, JSON-LD and theme
 * toggle). Hash those from the final HTML here so the meta policy matches what
 * was actually emitted.
 */
const cspInlineScriptHashes = () => ({
  name: "csp-inline-script-hashes",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const walk = async (folder) => {
        for (const entry of await readdir(folder, { withFileTypes: true })) {
          const path = join(folder, entry.name);
          if (entry.isDirectory()) {
            await walk(path);
          } else if (entry.name.endsWith(".html")) {
            const html = await readFile(path, "utf8");
            const hashes = new Set();
            for (const match of html.matchAll(INLINE_SCRIPT)) {
              hashes.add(`'sha256-${createHash("sha256").update(match[1]).digest("base64")}'`);
            }
            if (hashes.size === 0) continue;
            const patched = html.replace(CSP_META, (meta, content) => {
              let updated = content;
              for (const hash of hashes) {
                if (updated.includes(hash)) continue;
                updated = updated.replace(/script-src([^;]*)/i, `script-src$1 ${hash}`);
              }
              return `<meta http-equiv="content-security-policy" content="${updated}"`;
            });
            if (patched !== html) await writeFile(path, patched);
          }
        }
      };
      await walk(fileURLToPath(dir));
    },
  },
});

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
  integrations: [cspInlineScriptHashes()],
  security: {
    csp: {
      algorithm: "SHA-256",
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "form-action 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "manifest-src 'self'",
        "media-src 'self'",
        "worker-src 'self'",
        "upgrade-insecure-requests",
      ],
      styleDirective: {
        resources: ["'self'", "'unsafe-inline'"],
      },
    },
  },
  session: false,
  vite: { define: { __PUBLISH_CUTOFF__: JSON.stringify(publishCutoff) } },
  markdown: {
    syntaxHighlight: false,
    smartypants: false,
    remarkPlugins: [remarkCodeBlocks, remarkFigures],
    rehypePlugins: [rehypeImagePriority],
  },
});
