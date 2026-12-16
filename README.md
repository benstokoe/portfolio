# Ben Stokoe portfolio

Astro site, deployed to Cloudflare Workers. All content lives in markdown under `src/content/`:

- `site/site.md` – name, email, socials, nav, contact blurb
- `pages/*.md` – home, work, about, blog and contact page copy
- `projects/*.md` – work projects (frontmatter + company description as body)
- `blog/*.md` – blog posts (markdown body; images in `src/assets/blog`)

Schemas are in `src/content.config.ts`. Images referenced by content live in `src/assets/`.

This is a pnpm project: `packageManager` pins pnpm 12 and Node 22.23.4+ is required (`engines`). pnpm blocks dependency build scripts by default, so `pnpm-workspace.yaml` lists the ones that are allowed (`allowBuilds`: esbuild, workerd) — keep that list when upgrading them.

Everything except `/blog/[uid]` and `POST /api/vote/[uid]` is prerendered at build time.

## Commands

- `pnpm dev` – Astro dev server (votes show 0 unless a local D1 database is set up, see below)
- `pnpm build` – production build into `dist/`
- `pnpm preview` – build, then serve the Worker locally with `wrangler dev`
- `pnpm deploy` – build, then `wrangler deploy`
- `pnpm check` – type/content check
- `pnpm lint` – ESLint
- `pnpm og:image` – re-render `public/og-image.png` (1200×630) from `design/og-image.html`

## Social card

`public/og-image.png` is generated, not hand-drawn: `design/og-image.html` is the source (Allo from `src/assets/fonts`, Rosé Pine palette, name + role + host), and `scripts/og-image.mjs` serves the repo over a throwaway localhost port, screenshots the page at exactly 1200×630 with a local headless Chrome and writes the PNG. The script uses `CHROME_PATH`, then a Playwright Chromium from the ms-playwright cache, then system Chrome. Edit the HTML, run `pnpm og:image`, commit the PNG.

## Blog votes (Cloudflare D1)

Votes are stored in D1 and incremented with a single statement so concurrent votes cannot be lost:

```sql
INSERT INTO votes (uid, votes) VALUES (?, 1)
ON CONFLICT (uid) DO UPDATE SET votes = votes + 1
RETURNING votes
```

1. The database already exists: `portfolio-votes` (`deabff56-77ff-478e-a5e7-1a5ae533fd06`), bound to the Worker as `DB` in `wrangler.jsonc`. A new environment needs it again:

   ```sh
   pnpm exec wrangler login
   pnpm exec wrangler d1 create portfolio-votes   # then put the printed id in wrangler.jsonc
   ```

2. Apply the schema (`migrations/0001_create_votes.sql`) to the deployed database:

   ```sh
   pnpm db:migrate:local    # local sqlite in .wrangler/state, for `wrangler dev`
   pnpm db:migrate:remote   # the real database (needs `wrangler login`)
   ```

   The migrations read `wrangler.jsonc` directly, so no build is needed first.

   Or run the statements directly:

   ```sh
   pnpm exec wrangler d1 execute portfolio-votes --remote --file=./migrations/0001_create_votes.sql
   ```

When the `DB` binding is missing (for example a plain `astro dev` without wrangler), pages render 0 votes and the vote endpoint returns `{ "votes": 0 }` instead of failing.

## Deploying

`wrangler.jsonc` at the repo root is the source of truth for the Worker name, compatibility date, vars and the `DB` binding. The Astro build adds the entry point and assets: it writes a complete deploy config to `dist/server/wrangler.json` (entry `entry.mjs`, assets `../client`, plus the `ASSETS` and `SESSION` bindings) and points `.wrangler/deploy/config.json` at it. That redirect is what lets plain `wrangler` commands run from the repo root, so both scripts are short:

```sh
pnpm preview            # pnpm build && wrangler dev
pnpm deploy             # pnpm build && wrangler deploy
```

The redirect only exists after a build. Running `wrangler deploy` before `pnpm build` fails with "the redirected configuration path … does not exist"; build first, or use `pnpm deploy`, which builds.

Don't add `main` or an `assets.directory` to `wrangler.jsonc`: the adapter resolves the config during the build (before `dist/` exists) and a root `main` pointing into `dist/` makes every clean build fail with "The provided Wrangler config main field … doesn't point to an existing file". Check the resolved Worker without deploying:

```sh
pnpm build && pnpm exec wrangler deploy --dry-run   # prints modules, assets count and bindings
```

### Cloudflare Workers Builds (git integration)

1. In the Cloudflare dashboard go to **Workers & Pages → Create → Workers → Connect to Git**, and pick this repository.
2. Build command: `pnpm build`. Deploy command: `pnpm exec wrangler deploy`.
3. The D1 binding comes from `wrangler.jsonc` (`DB` → `portfolio-votes`); if you create the Worker from the dashboard instead, add it under **Settings → Bindings → D1 database** with variable name `DB`.
4. The Astro adapter also declares a `SESSION` KV namespace binding for Astro sessions; the site does not use sessions, but leave the auto-provisioned namespace in place if Cloudflare asks for it.

There are no secrets stored in the repository; nothing else needs to be configured.
