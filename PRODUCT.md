# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: prospective engagers.** Client-side engineering leads, digital agency producers, and hiring managers in the UK and Europe evaluating a senior/freelance front-end contractor. They arrive from a CV, a LinkedIn profile, a referral, or an email signature, usually on a phone, and often between meetings. Their job: decide within a minute or two whether Ben is credible for React/Next.js contract work, then find a way to contact him. (inferred from site copy and page structure)
- **Secondary: front-end peers.** Developers who land on a blog post from search or a link, and who build a small amount of residual credibility for the primary audience. (inferred from the 2014–2017 blog archive)

## Product Purpose

A personal portfolio for Ben Stokoe, a freelance/senior front-end developer in London. It exists to turn a skim into an enquiry: show the calibre of recent work and clients, establish seniority and specialism (React/Next.js, design systems, replatforming), and make email contact effortless. A blog archive is kept as secondary evidence of depth and long experience.

Success (inferred from the brief and site copy, not stated by Ben): a visitor reaching the contact block or emailing after viewing at least one project, rather than bouncing from the homepage.

## Positioning

Twelve years in tech and nine in React, "since the very first betas", delivered as contract/senior work for large UK brands and retailers: Eurostar, Debenhams, John Lewis, Laura Ashley, Sky, LEGO, Now TV, Checkatrade, Glassette. The claim is long-run seniority inside big, real production sites, not side-project novelty.

## Operating Context

- Content is authored as markdown in the repo under `src/content/` (`site.md`, `pages/`, `projects/`, `blog/`), so the site is updated by editing files and redeploying, not through a CMS.
- Project entries carry a real screenshot, client name, description, role, technologies, and date; blog posts carry a cover image, date, and tags.
- Visitors compare projects quickly, scan role and technology labels, and look for a direct email address.
- Blog posts carry a vote button (Cloudflare D1) as a small engagement signal.

## Capabilities and Constraints

- Astro 7 with content collections; `@astrojs/cloudflare` on Cloudflare Workers, D1 for blog votes.
- Routes: `/`, `/work`, `/work/[slug]`, `/about`, `/blog`, `/blog/[uid]`, `/contact`, `POST /api/vote/[uid]`. Everything except the blog post route and the vote API is prerendered.
- `/contact` exists as a route but is intentionally a single contact block (the footer contact section is the whole page).
- Images are build-time optimised to AVIF via `astro:assets`; the Allo variable font is self-hosted.
- pnpm, ESLint, `astro check`. No CMS, no analytics, no newsletter, no comments.
- Undecided / not present: rates, availability calendar, testimonials, case-study metrics, client logos licensing terms, a CV download. Do not invent any of these.

## Brand Commitments

- Rosé Pine dark palette (primary `#c4a7e7`, secondary `#ebbcba`, accent `#9ccfd8`, info `#f6c177`, base `#191724`), mapped through daisyUI semantic tokens.
- Allo variable typeface throughout; no second family.
- Voice: first person, warm, plain, understated British. Short sentences. No corporate filler, no exclamation-heavy sales copy.
- Motion is Ben-approved and delivered over two rounds (hero entrance, scroll reveals, hover/press, vote count roll, route crossfades, mobile menu). It is identity, not decoration to be removed.
- The existing composition (oversized light-weight display type, card grid with browser-chrome styling, colourful section headings) is the design. Refinement only; no redesign, no palette or font swap.

## Evidence on Hand

- 12 project entries with real screenshots and client logos: Eurostar, Debenhams, Laura Ashley, John Lewis, Sky, LEGO, Now TV, Checkatrade, Glassette, Crafty Party Box, Crafty Party Box v2, Safar London.
- 8 blog posts, 2014–2017, real technical writing with screenshots.
- Real contact details: `mail@benstokoe.co.uk`, GitHub, LinkedIn.
- Absent: testimonials, quantified outcomes, client quotes, rates, availability dates. Do not fabricate them.

## Product Principles

1. **The work is the argument.** Project screenshots and client names do the persuading; chrome and copy stay out of their way.
2. **One minute to trust.** A first-time visitor must be able to answer "who is this, what do they do, can they do my job, how do I reach them" without scrolling twice.
3. **Contact is never far away.** Email is reachable from any scroll position and never buried behind a form.
4. **Longevity over novelty.** Twelve years of work reads as steady seniority, not trend-chasing; the design should feel authored and current without looking like this year's template.
5. **Refine, don't redecorate.** Existing identity, copy, and motion are the baseline; every change must earn its place against them.

## Accessibility & Inclusion

- Working bar: WCAG 2.2 AA. Keyboard operability across every route, visible focus, sufficient contrast on the dark palette, and honoured `prefers-reduced-motion` (inferred from the existing motion layer's reduced-motion support and the brief's verification requirements).
