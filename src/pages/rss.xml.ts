import type { APIRoute } from "astro";

import { getPage, getPostsByDate, getSite, postDescription } from "@/lib/content";

export const prerender = true;

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const GET: APIRoute = async ({ site }) => {
  if (!site) {
    throw new Error("astro.config.mjs has no `site`, so the RSS feed cannot build absolute URLs.");
  }

  const posts = await getPostsByDate();
  const page = await getPage("blog");
  const siteData = await getSite();

  const feedUrl = new URL("/rss.xml", site).href;
  const blogUrl = new URL("/blog", site).href;
  const lastBuildDate = posts[0]?.data.publishDate.toUTCString() ?? new Date().toUTCString();

  const items = posts.map((post) => {
    const link = new URL(`/blog/${post.id}`, site).href;
    const categories = post.data.tags
      .map((tag) => `<category>${escapeXml(tag)}</category>`)
      .join("");

    return [
      "<item>",
      `<title>${escapeXml(post.data.title)}</title>`,
      `<link>${link}</link>`,
      `<guid isPermaLink="true">${link}</guid>`,
      `<pubDate>${post.data.publishDate.toUTCString()}</pubDate>`,
      categories,
      `<description>${escapeXml(postDescription(post))}</description>`,
      "</item>",
    ]
      .filter(Boolean)
      .join("\n");
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${escapeXml(siteData.data.name)} | Blog</title>
<link>${blogUrl}</link>
<atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />
<description>${escapeXml(page.data.metaDescription ?? "")}</description>
<language>en</language>
<lastBuildDate>${lastBuildDate}</lastBuildDate>
${items.join("\n")}
</channel>
</rss>
`;

  return new Response(xml, {
    headers: { "content-type": "application/rss+xml; charset=utf-8" },
  });
};
