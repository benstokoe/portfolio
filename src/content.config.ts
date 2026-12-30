import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { defineCollection } from "astro:content";

const colour = z.enum(["primary", "secondary", "accent", "info"]);

const site = defineCollection({
  loader: glob({ pattern: "site.md", base: "./src/content/site" }),
  schema: z.object({
    name: z.string(),
    email: z.email(),
    socials: z.array(z.object({ title: z.string(), link: z.string().url() })),
    nav: z.array(z.object({ label: z.string(), href: z.string(), colour })),
    contact: z.object({ title: z.string(), headingOne: z.string(), headingTwo: z.string() }),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/pages" }),
  schema: z.object({
    title: z.string().optional(),
    colour: colour.optional(),
    metaTitle: z.string().optional(),
    metaDescription: z.string().optional(),
    hero: z
      .object({
        eyebrow: z.string().optional(),
        taglineOne: z.string(),
        taglineTwo: z.string(),
        taglineThree: z.string(),
        taglineFour: z.string(),
        deck: z.string().optional(),
      })
      .optional(),
    workTitle: z.string().optional(),
    blogTitle: z.string().optional(),
    clientsTitle: z.string().optional(),
    aboutTitle: z.string().optional(),
    aboutLinkText: z.string().optional(),
    availability: z
      .object({
        headline: z.string(),
        detail: z.string(),
      })
      .optional(),
    ctaPrimary: z.object({ label: z.string(), href: z.string() }).optional(),
    ctaSecondary: z.object({ label: z.string(), href: z.string() }).optional(),
    stats: z
      .array(
        z.object({
          label: z.string(),
          value: z.number().optional(),
          tech: z.string().optional(),
        }),
      )
      .optional(),
    techStats: z
      .object({
        title: z.string(),
        stats: z.array(z.object({ label: z.string(), since: z.coerce.date() })),
      })
      .optional(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      slug: z.string().optional(),
      name: z.string(),
      metaTitle: z.string().optional(),
      metaDescription: z.string().optional(),
      description: z.string(),
      kind: z.enum(["work", "independent"]).default("work"),
      featured: z.boolean().default(false),
      role: z.string(),
      technologies: z.string(),
      date: z.coerce.date().optional(),
      order: z.number(),
      url: z.string().url().optional(),
      image: image(),
      imageAlt: z.string().optional(),
      logo: image().optional(),
      logoAlt: z.string().optional(),
    }).superRefine((project, ctx) => {
      if (project.featured && project.kind !== "work") {
        ctx.addIssue({
          code: "custom",
          path: ["featured"],
          message: "Only kind: work projects can be featured.",
        });
      }
    }),
});

const blog = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/blog" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      publishDate: z.coerce.date(),
      image: image(),
      imageAlt: z.string().optional(),
      tags: z.array(z.string()).default([]),
      metaTitle: z.string().optional(),
      metaDescription: z.string().optional(),
    }),
});

export const collections = { site, pages, projects, blog };
