import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

import rehypeImagePriority from "./src/lib/rehype-image-priority.mjs";
import remarkCodeBlocks from "./src/lib/remark-code-blocks.mjs";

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
    remarkPlugins: [remarkCodeBlocks],
    rehypePlugins: [rehypeImagePriority],
  },
});
