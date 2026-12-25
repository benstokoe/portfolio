import type { CollectionEntry } from "astro:content";

export const absoluteUrl = (site: URL, path: string) => new URL(path, site).href;

export const personId = (site: URL) => `${absoluteUrl(site, "/")}#person`;

export const websiteId = (site: URL) => `${absoluteUrl(site, "/")}#website`;

export type Crumb = { name: string; path: string };

export const breadcrumbList = (site: URL, canonical: string, crumbs: Crumb[]) => ({
  "@type": "BreadcrumbList",
  "@id": `${canonical}#breadcrumb`,
  itemListElement: crumbs.map((crumb, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: crumb.name,
    item: absoluteUrl(site, crumb.path),
  })),
});

export const blogPosting = (
  site: URL,
  canonical: string,
  post: CollectionEntry<"blog">,
  description: string,
) => ({
  "@type": "BlogPosting",
  "@id": `${canonical}#article`,
  headline: post.data.title,
  description,
  datePublished: post.data.publishDate.toISOString(),
  image: new URL(post.data.image.src, site).href,
  author: { "@id": personId(site) },
  publisher: { "@id": personId(site) },
  mainEntityOfPage: { "@id": canonical },
  isPartOf: { "@id": websiteId(site) },
  inLanguage: "en",
  ...(post.data.tags.length > 0 && { keywords: post.data.tags.join(", ") }),
});

export const projectWork = (
  site: URL,
  canonical: string,
  project: CollectionEntry<"projects">,
) => ({
  "@type": "CreativeWork",
  "@id": `${canonical}#project`,
  name: project.data.name,
  description: project.data.description,
  url: canonical,
  ...(project.data.url && { sameAs: project.data.url }),
  image: new URL(project.data.image.src, site).href,
  creator: { "@id": personId(site) },
  ...(project.data.date && { dateCreated: project.data.date.toISOString().slice(0, 10) }),
  keywords: project.data.technologies,
  inLanguage: "en",
});
