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

export const getPostsByDate = async () =>
  (await getCollection("blog")).sort(
    (a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime(),
  );

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const emphasis = (text: string) =>
  escapeHtml(text).replace(/\*([^*]+)\*/g, '<span class="text-accent">$1</span>');
