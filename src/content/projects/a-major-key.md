---
name: "A Major Key"
metaTitle: "A Major Key: Astro site with Sanity Studio | Ben Stokoe"
metaDescription: "Astro marketing site for A Major Key with an embedded Sanity Studio managing services, team and case studies, deployed on Vercel."
description: "Marketing site for A Major Key, a commercial partner for producers of immersive, competitive socialising and experiential entertainment, built with Astro and an embedded Sanity Studio."
kind: "independent"
role: "Full Stack Developer"
technologies: "Astro, Sanity, Tailwind CSS, TypeScript, Vercel"
date: "2026-12-01"
order: 14
url: "https://a-major-key.vercel.app"
image: "../../assets/projects/a-major-key.png"
imageAlt: "A Major Key Desktop image"
---

## In Brief

A Major Key is Rich Major's sales and commercial partner practice for producers of immersive, competitive socialising and experiential entertainment. The work behind it includes The Traitors: Live Experience, immersive versions of The Great Gatsby and Peaky Blinders: The Rise, projection-mapped experiences and immersive Christmas dive bars.

The site has two jobs: set out what the practice does across five services, and give it somewhere to prove that with selected work and a founder profile. I built the Astro front end, the Sanity content model behind it and the Tailwind CSS v4 design system, then shipped it on Vercel with the Studio embedded at `/studio` so the copy stays with the person who owns it.

## Before and after

Before the rebuild, amajorkey.com was a single scrolling Canva page: a blue and orange hero over "Ticketing & Sales for an experiential world", three text links — Home, Talk to us and About Rich — and the services laid out as sections further down the same page. The rebuild keeps the same practice and spreads it across five pages — Home, Services, Case Studies, Team and Contact — on a warm off-white base with photography, a clay accent and a light/dark theme toggle.

![Before: the original amajorkey.com home page, a single Canva page with a blue and orange hero.](../../assets/projects/a-major-key/before-home.png)

![After: the rebuilt home page, the first of five pages fed from Sanity.](../../assets/projects/a-major-key/home.png)

![Before: the original site at 390, three text links in the nav and centred hero copy.](../../assets/projects/a-major-key/before-home-mobile.png)

![After: the rebuilt home page at 390, a panel nav and single-column hero.](../../assets/projects/a-major-key/home-mobile.png)

## My Role

I was the full stack developer on the build:

- Modelled the Sanity schemas for services, team members, case studies, home, contact and site settings.
- Built the Astro pages, layout and components, including the header, mobile nav panel and theme toggle.
- Set up the Tailwind CSS v4 theme, replacing the earlier token file and scoped component CSS.
- Added the motion layer: scroll-driven entrances, list staggers, press feedback and the accent on the word "major".
- Wrote the Vitest suites around the client-side behaviour and the Sanity fetchers, and deployed the site to Vercel.

## In Detail

### Content Rich can edit, not copy buried in components

Every page is rendered from Sanity: a `home` singleton for the hero and intro, `service` documents for the five offerings, `teamMember` for the founder profile, `caseStudy` for selected work, and `siteSettings` and `contact` for the global copy.

The Studio is mounted inside the Astro app at `/studio` through `@sanity/astro`, with `sanity.config.ts` carrying the project config. That keeps one deployment and one domain: Rich logs in at `/studio` and edits the same content the pages fetch, rather than moving between a marketing site and a separate Studio host.

![The Sanity Studio login at /studio, served by the same Astro app.](../../assets/projects/a-major-key/studio.png)

### A build that survives a missing or broken dataset

Content is fetched through a small client wrapper in `src/lib/sanity/client.ts`. When Sanity environment variables are absent the client returns `null`, and every fetcher — services, team, case studies, home, contact, site settings — catches errors and returns an empty list or `null` instead of throwing. A placeholder project id keeps the integration happy when there is no real dataset configured.

The effect is that a misconfigured preview, a missing variable or an unreachable dataset never fails the deploy. Pages render their empty state and the rest of the site keeps working.

![The case studies index, rendered from the caseStudy schema. The live dataset currently holds a single test entry.](../../assets/projects/a-major-key/case-studies.png)

### A Tailwind v4 theme in place of bespoke CSS

The original build kept design tokens in a `tokens.css` file and styled each component with scoped CSS. I moved the whole site to Tailwind CSS v4 through `@tailwindcss/vite`, which puts the theme in one place in CSS and lets the components stay utility-first.

The theme carries the palette, type scale and light/dark surfaces. Small pieces of logic that copy needs at runtime stay in TypeScript: `highlightMajor` escapes editor-supplied text and wraps the standalone word "major" in the clay accent — whole-word only, so "amajorkey" and "majority" are left alone.

![Home: the hero, founder intro and featured work, all fed from Sanity.](../../assets/projects/a-major-key/home.png)

### Motion with a reduced-motion fallback

Each interaction has its own short plan in `plans/`, from the mobile nav panel sliding as one unit to the services list staggering in on scroll, link icons nudging on hover and the nav toggle pressing in. The home highlight card uses a scroll-driven `view()` timeline so it enters as it comes into view.

Scroll-driven effects degrade to visible content when `prefers-reduced-motion` is set, so the motion is an enhancement rather than a requirement for reading the page. The theme toggle keeps the reader's choice in `localStorage` and swaps the icon to match.

![The mobile home page: single-column hero, stacked credentials and a panel nav.](../../assets/projects/a-major-key/home-mobile.png)

### Tested where it can regress

Vitest with jsdom covers the moving parts that are easy to break: the nav toggle, the contact form, theme persistence, the `"major"` highlight and each Sanity fetcher and its failure path.

![Services: each Sanity service renders as a numbered row with icon, summary and description.](../../assets/projects/a-major-key/services.png)

![The team page, rendered from a teamMember document: Rich Major's founder profile, credentials and call to action.](../../assets/projects/a-major-key/team.png)

## The Outcome

A five-page marketing site — Home, Services, Case Studies, Team and Contact — live at [a-major-key.vercel.app](https://a-major-key.vercel.app). Services, team members, case studies and page copy are edited in the embedded Sanity Studio at `/studio`; the static Astro build keeps running when the dataset is unreachable; and the Tailwind v4 theme gives the practice a single place to change its look.
