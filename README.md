# Ben Stokoe portfolio

Astro site. All content lives in markdown under `src/content/`:

- `site/site.md` – name, email, socials, nav, contact blurb
- `pages/*.md` – home, work, about, blog and contact page copy
- `projects/*.md` – work projects (frontmatter + company description as body)
- `blog/*.md` – blog posts (markdown body; images in `src/assets/blog`)

Schemas are in `src/content.config.ts`. Images referenced by content live in `src/assets/`.

## Commands

- `yarn dev` – dev server
- `yarn build` – production build (Vercel output in `.vercel/output`)
- `yarn check` – type/content check

Blog post votes use Vercel KV (`KV_REST_API_URL`, `KV_REST_API_TOKEN`); without them posts show 0 votes.
