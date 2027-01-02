import { getCollection, getEntry } from "astro:content";
import { differenceInYears, format } from "date-fns";

export const getSite = async () => (await getEntry("site", "site"))!;

export const formatDate = (date: Date) => format(date, "d MMM yyyy");

export const getPage = async (id: string) => {
  const page = await getEntry("pages", id);
  if (!page) throw new Error(`Missing page content: src/content/pages/${id}.md`);
  return page;
};

export const projectSlug = (project: { id: string; data: { slug?: string } }) =>
  project.data.slug ?? project.id;

export const getStatStrip = async (now = new Date()) => {
  const [home, about, projects] = await Promise.all([
    getPage("home"),
    getPage("about"),
    getProjectsByDate(),
  ]);
  const sinceByTech = new Map(
    (about.data.techStats?.stats ?? []).map((stat) => [stat.label, stat.since]),
  );
  const years = (home.data.stats ?? []).map((stat) => {
    if (stat.value !== undefined) return { value: stat.value, label: stat.label };
    const since = stat.tech ? sinceByTech.get(stat.tech) : undefined;
    if (!since) {
      throw new Error(
        `Stat "${stat.label}" needs a value or a matching techStats entry in src/content/pages/about.md`,
      );
    }
    return { value: differenceInYears(now, since), label: stat.label };
  });
  return [
    ...years,
    {
      value: projects.filter((project) => project.data.logo).length,
      label: projects.filter((project) => project.data.logo).length === 1 ? "brand" : "brands",
    },
  ];
};

export const getProjectsByDate = async () =>
  (await getCollection("projects")).sort(
    (a, b) => (b.data.date?.getTime() ?? -Infinity) - (a.data.date?.getTime() ?? -Infinity),
  );

export const getFeaturedProject = async () => {
  const projects = await getProjectsByDate();
  const featured = projects.find((project) => project.data.featured);
  if (featured) {
    if (featured.data.kind !== "work") {
      throw new Error(`Featured project "${featured.data.name}" must have kind: work`);
    }
    return featured;
  }
  return projects.find((project) => project.data.kind === "work");
};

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

export const postDescription = (post: {
  data: { metaDescription?: string };
  body?: string;
}) => {
  if (post.data.metaDescription) return post.data.metaDescription;
  const excerpt = (post.body ?? "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return excerpt.length > 155 ? `${excerpt.slice(0, 152).trimEnd()}…` : excerpt;
};

const sharedTechnologies = (a: string[], b: string[]) => {
  const keys = new Set(b.map((value) => value.trim().toLowerCase()));
  return a.filter((value) => keys.has(value.trim().toLowerCase())).length;
};

export const getRelatedProjects = async (tags: string[], limit = 4) => {
  if (tags.length === 0) return [];
  const projects = await getProjectsByOrder();
  return projects
    .map((project, order) => ({
      project,
      order,
      shared: sharedTechnologies(tags, project.data.technologies.split(",")),
    }))
    .filter(({ shared }) => shared > 0)
    .sort((a, b) => b.shared - a.shared || a.order - b.order)
    .slice(0, limit)
    .map(({ project }) => project);
};

export const getRelatedPosts = async (technologies: string, limit = 3) => {
  const techs = technologies.split(",");
  const posts = await getPostsByDate();
  return posts.filter((post) => sharedTechnologies(techs, post.data.tags) > 0).slice(0, limit);
};

export const getAdjacentPosts = async (id: string) => {
  const posts = await getPostsByDate();
  const index = posts.findIndex((post) => post.id === id);
  return {
    newer: index > 0 ? posts[index - 1] : undefined,
    older: index >= 0 && index < posts.length - 1 ? posts[index + 1] : undefined,
  };
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const emphasis = (text: string) =>
  escapeHtml(text).replace(/\*([^*]+)\*/g, '<span class="text-ink-primary">$1</span>');
