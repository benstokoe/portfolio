import type { CollectionEntry } from "astro:content";

import blogCover from "@/assets/blog/while-working-on-an-old-project-i-wanted-to-make-it-responsive-while-doing-this-i-faced-the-usual-task-of-resizing-the-header-font-cover.png";
import projectImage from "@/assets/projects/eurostar.png";

export type ProjectEntry = CollectionEntry<"projects">;
export type PostEntry = CollectionEntry<"blog">;
export type SiteEntry = CollectionEntry<"site">;

const baseProject = {
  data: {
    kind: "work" as const,
    featured: false,
    technologies: "React, Next.js, TypeScript",
    order: 1,
    image: projectImage,
  },
};

const project = (id: string, data: Partial<ProjectEntry["data"]>): ProjectEntry =>
  ({ id, data: { ...baseProject.data, ...data } }) as unknown as ProjectEntry;

const post = (id: string, data: Partial<PostEntry["data"]>): PostEntry =>
  ({
    id,
    body: "",
    data: {
      title: "Post",
      publishDate: new Date("2026-01-01"),
      image: blogCover,
      tags: [],
      ...data,
    },
  }) as unknown as PostEntry;

export const worstSite = {
  data: {
    name: "Aleksandra Wiśniewska-Kowalczyk",
    email: "bartholomew.fitzgerald@northwind-industries-holdings.example.com",
    socials: [
      { title: "GitHub — open source experiments", link: "https://github.com/benstokoe" },
      { title: "LinkedIn", link: "https://www.linkedin.com/in/benstokoe/" },
      {
        title: "Benachrichtigungseinstellungssystemmigration",
        link: "https://example.com/",
      },
    ],
    nav: [
      { label: "Work", href: "/work", colour: "primary" as const },
      { label: "Writing & case studies", href: "/blog", colour: "accent" as const },
      { label: "Kontaktieren Sie uns", href: "/contact", colour: "info" as const },
    ],
    contact: {
      title: "Let's work together on something ambitious.",
      headingOne: "LET'S WORK TOGETHER",
      headingTwo: "ON SOMETHING AMBITIOUS",
    },
  },
} as unknown as SiteEntry;

export const worstProjects: ProjectEntry[] = [
  project("international-replatforming", {
    order: 1,
    featured: true,
    name: "International e-commerce replatforming across fourteen European markets",
    description:
      "Moved a legacy storefront for a multinational retailer onto a composable stack, with localised checkout, tax and delivery across fourteen markets.\nSecond paragraph that never shows in the card.",
    role: "Senior Product Design Engineer, Platform Infrastructure",
    technologies:
      "React, Next.js, TypeScript, Shopify Hydrogen, GraphQL, Cloudflare Workers, Tailwind CSS, Playwright",
    date: new Date("2025-03-01"),
    url: "https://www.example.com/workspaces/northwind/projects/replatforming",
  }),
  project("benachrichtigungseinstellung", {
    order: 2,
    name: "Benachrichtigungseinstellungssystemmigration",
    description:
      "A notification preferences system migrated without a single lost subscription.",
    role: "Front-end developer",
    technologies: "TypeScript",
  }),
  project("wang-xiuying", {
    order: 3,
    kind: "independent",
    name: "王秀英工作室 — منصة التجارة الإلكترونية",
    description: "CJK and right-to-left project name with no spaces in the first part.",
    role: "Principal engineer",
    technologies: "Astro",
    date: new Date("2024-06-01"),
  }),
  project("fox-studio", {
    order: 4,
    kind: "independent",
    name: "🦊 Fox Studio",
    description: "Emoji-first name and a one-word description.",
    role: "Founder & developer",
    technologies: "",
  }),
  project("script-name", {
    order: 5,
    name: "<script>alert(1)</script> & Sons **Ltd**",
    description: "Markup characters in a project name must render as literal text.",
    role: "Developer",
    technologies: "React",
    date: new Date("2023-01-01"),
  }),
  project("jo", {
    order: 6,
    name: "Jo",
    description: "Short name, missing year and URL.",
    role: "Dev",
    technologies: "CSS",
  }),
];

export const worstPosts: PostEntry[] = [
  post("long-title", {
    title:
      "Why I stopped putting the use client directive on every component boundary, and what I built instead two years later",
    publishDate: new Date("2026-12-17"),
    tags: [
      "design",
      "frontend",
      "q3",
      "urgent",
      "needs-review",
      "react",
      "nextjs",
      "typescript",
      "performance",
      "accessibility",
      "customer-feedback-from-enterprise-onboarding",
      "astro",
    ],
  }),
  post("unbreakable", {
    title: "Benachrichtigungseinstellungssystemmigration",
    publishDate: new Date("2026-11-01"),
    tags: ["Benachrichtigungseinstellungssystemmigration"],
  }),
  post("cjk", {
    title: "王秀英的博客文章：在边缘运行时部署无服务器应用的一些经验",
    publishDate: new Date("2026-10-01"),
    tags: ["边缘计算", "性能"],
  }),
  post("single", {
    title: "A",
    publishDate: new Date("2026-09-01"),
    tags: [],
  }),
  post("escapes", {
    title: "<script>alert(1)</script> & **bold** text",
    publishDate: new Date("2026-08-01"),
    tags: ["<b>tag</b>"],
  }),
];

export const worstStats = [
  { value: 0, label: "years in tech" },
  { value: 1, label: "brands" },
  {
    value: 1284,
    label: "projects shipped across retail, finance, media and travel",
  },
  { value: 1000000, label: "lines of code reviewed" },
];

export const worstHero = {
  eyebrow: "Aleksandra Wiśniewska-Kowalczyk — Senior Product Design Engineer, Platform Infrastructure",
  availability: { headline: "Available for contract work from February 2027", detail: "" },
  taglineOne: "I build the front",
  taglineTwo: "end of *Benachrichtigungseinstellungssystemmigration* sites",
  taglineThree: "*already use.*",
  taglineFour: "王秀英的博客文章：在边缘运行时部署无服务器应用",
  deck: "Storefronts, design systems and replatforms for Eurostar, Debenhams, John Lewis, Sky and LEGO — from first sketch to the fourteenth market launch.",
  ctaPrimary: { label: "Start a project with Aleksandra", href: "/contact" },
  ctaSecondary: { label: "See the selected work", href: "#work" },
};

export const hugeProjects = (count: number): ProjectEntry[] =>
  Array.from({ length: count }, (_, index) =>
    project(`project-${index + 1}`, {
      order: index + 1,
      name: `Project ${index + 1}`,
      description: "A shipped project.",
      role: "Front-end developer",
      technologies: "React",
      date: new Date("2024-01-01"),
    }),
  );
