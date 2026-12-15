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

## Blog votes (Cloudflare D1)

Votes are stored in D1 and incremented with a single statement so concurrent votes cannot be lost:

```sql
INSERT INTO votes (uid, votes) VALUES (?, 1)
ON CONFLICT (uid) DO UPDATE SET votes = votes + 1
RETURNING votes
```

1. Create the database (needs `pnpm exec wrangler login` once):

   ```sh
   pnpm exec wrangler d1 create portfolio-votes
   ```

2. Copy the printed `database_id` into the `d1_databases[0].database_id` placeholder in `wrangler.jsonc`.

3. Apply the schema (`migrations/0001_create_votes.sql`):

   ```sh
   pnpm db:migrate:local    # local sqlite, for `wrangler dev`
   pnpm db:migrate:remote   # the real database
   ```

   Or run the statements directly:

   ```sh
   pnpm exec wrangler d1 execute portfolio-votes --remote --file=./migrations/0001_create_votes.sql
   ```

When the `DB` binding is missing (for example a plain `astro dev` without wrangler), pages render 0 votes and the vote endpoint returns `{ "votes": 0 }` instead of failing.

## Deploying

The Worker entry is `dist/server/entry.mjs` and the static assets are in `dist/client`; the adapter writes the full deploy config to `dist/server/wrangler.json` during the build, which is why the scripts pass `-c dist/server/wrangler.json`.

### Cloudflare Workers Builds (git integration)

1. In the Cloudflare dashboard go to **Workers & Pages → Create → Workers → Connect to Git**, and pick this repository.
2. Build command: `pnpm build`. Deploy command: `pnpm exec wrangler deploy -c dist/server/wrangler.json`.
3. Add the D1 binding to the deployed Worker: **Settings → Bindings → D1 database**, variable name `DB`, database `portfolio-votes` (the id in `wrangler.jsonc` is a placeholder for local use).
4. The Astro adapter also declares a `SESSION` KV namespace binding for Astro sessions; the site does not use sessions, but leave the auto-provisioned namespace in place if Cloudflare asks for it.

There are no secrets stored in the repository; nothing else needs to be configured.
