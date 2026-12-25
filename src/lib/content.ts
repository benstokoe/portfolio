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

// Editor time is Europe/London, so compare London calendar days rather than UTC
// ones: a build at 00:30 BST is still the previous day in UTC.
const londonDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const isoDay = (date: Date) => londonDay.format(date);

export const isPublished = (post: { data: { publishDate: Date } }) =>
  isoDay(post.data.publishDate) <= __PUBLISH_CUTOFF__;

export const getPostsByDate = async () =>
  (await getCollection("blog", isPublished)).sort(
    (a, b) =>
      b.data.publishDate.getTime() - a.data.publishDate.getTime() ||
      a.data.title.localeCompare(b.data.title),
  );

export const getPost = async (id: string) => {
  const post = await getEntry("blog", id);
  return post && isPublished(post) ? post : undefined;
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const emphasis = (text: string) =>
  escapeHtml(text).replace(/\*([^*]+)\*/g, '<span class="text-ink-accent">$1</span>');
