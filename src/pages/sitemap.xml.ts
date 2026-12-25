import type { APIRoute } from "astro";

import { getPostsByDate, getProjectsByDate, projectSlug } from "@/lib/content";

const staticPages = ["/", "/about", "/work", "/blog", "/contact"];

const isoDate = (date?: Date) => (date ? date.toISOString().slice(0, 10) : undefined);

const entry = (loc: string, lastmod?: string) =>
  `<url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  if (!site) {
    throw new Error("astro.config.mjs has no `site`, so the sitemap cannot build absolute URLs.");
  }

  const projects = await getProjectsByDate();
  const posts = await getPostsByDate();

  const newest = (...dates: (Date | undefined)[]) => {
    const times = dates.flatMap((date) => (date ? [date.getTime()] : []));
    return times.length > 0 ? new Date(Math.max(...times)) : undefined;
  };

  const latestPost = newest(...posts.map((post) => post.data.publishDate));
  const latestProject = newest(...projects.map((project) => project.data.date));
  const staticLastmod: Record<string, Date | undefined> = {
    "/": newest(latestPost, latestProject),
    "/blog": latestPost,
    "/work": latestProject,
  };

  const urls = [
    ...staticPages.map((path) =>
      entry(new URL(path, site).href, isoDate(staticLastmod[path])),
    ),
    ...projects.map((project) =>
      entry(new URL(`/work/${projectSlug(project)}`, site).href, isoDate(project.data.date)),
    ),
    ...posts.map((post) =>
      entry(new URL(`/blog/${post.id}`, site).href, isoDate(post.data.publishDate)),
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;

  return new Response(xml, {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
};
