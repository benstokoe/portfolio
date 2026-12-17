import { getCollection, getEntry } from "astro:content";
import { format } from "date-fns";

export const getSite = async () => (await getEntry("site", "site"))!;

export const formatDate = (date: Date) => format(date, "d MMM yyyy");

export const getPage = async (id: string) => {
  const page = await getEntry("pages", id);
  if (!page) throw new Error(`Missing page content: src/content/pages/${id}.md`);
  return page;
};

export const projectSlug = (project: { id: string; data: { slug?: string } }) =>
  project.data.slug ?? project.id;

export const getProjectsByDate = async () =>
  (await getCollection("projects")).sort(
    (a, b) => (b.data.date?.getTime() ?? -Infinity) - (a.data.date?.getTime() ?? -Infinity),
  );

export const getProjectsByOrder = async () =>
  (await getCollection("projects")).sort((a, b) => a.data.order - b.data.order);

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

export const isPublished = (post: { data: { publishDate: Date } }) =>
  isoDay(post.data.publishDate) <= __PUBLISH_CUTOFF__;

export const getPostsByDate = async () =>
  (await getCollection("blog", isPublished)).sort(
    (a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime(),
  );

export const getPost = async (id: string) => {
  const post = await getEntry("blog", id);
  return post && isPublished(post) ? post : undefined;
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const emphasis = (text: string) =>
  escapeHtml(text).replace(/\*([^*]+)\*/g, '<span class="text-accent">$1</span>');
