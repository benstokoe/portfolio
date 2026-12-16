# Ben Stokoe portfolio

Astro site, deployed to Cloudflare Workers. All content lives in markdown under `src/content/`:

- `site/site.md` – name, email, socials, nav, contact blurb
- `pages/*.md` – home, work, about, blog and contact page copy
- `projects/*.md` – work projects (frontmatter + company description as body)
- `blog/*.md` – blog posts (markdown body; images in `src/assets/blog`)

Schemas are in `src/content.config.ts`. Images referenced by content live in `src/assets/`.

This is a pnpm project: `packageManager` pins pnpm 12 and Node 22.23.4+ is required (`engines`). pnpm blocks dependency build scripts by default, so `pnpm-workspace.yaml` lists the ones that are allowed (`allowBuilds`: esbuild, workerd) — keep that list when upgrading them.

Everything except `/blog/[uid]`, `POST /api/vote/[uid]` and `POST /api/contact` is prerendered at build time.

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

## Contact form (Cloudflare Email Routing)

`/contact` posts to `POST /api/contact`, which validates the submission server-side and sends it
through the Worker's `send_email` binding (`EMAIL` in `wrangler.jsonc`) with `env.EMAIL.send()`,
including both a plain-text and an HTML part. The form enhances with `fetch` when JavaScript is
available and falls back to a plain form post (the endpoint returns a small HTML result page) when
it is not.

### Who has to do what (Ben, in the Cloudflare dashboard)

1. **Have a zone in the same Cloudflare account as the Worker.** Email Routing can only send from
   an address on a domain in your account, so a `workers.dev` sender is not possible. If
   `benstokoe.co.uk` lives in this account, that zone is all you need.
2. **Enable Email Routing on it:** **Compute → Email Service → Email Routing → Onboard Domain**,
   pick the domain and let Cloudflare add the MX, SPF and DKIM records (5–15 minutes to resolve).
3. **Add and verify a destination address:** **Email Routing → Destination Addresses**, enter the
   inbox you want the messages in (`mail@benstokoe.co.uk` today), then open the verification email
   Cloudflare sends and click **Verify email address**. Unverified destinations are rejected.
4. **Set the sender** in `wrangler.jsonc`: `CONTACT_FROM` must be an address on the routed zone
   (`website@benstokoe.co.uk` by default). No mailbox is needed to send from it, but add an Email
   Routing rule for it if you want replies to that address to reach you.
5. **Keep the binding allowlist in step** with `CONTACT_TO`: `allowed_destination_addresses` in the
   `EMAIL` binding must list the same address, or sends fail with `E_RECIPIENT_NOT_ALLOWED`.
6. **Deploy** (`pnpm deploy`, or a Workers Builds deploy): the binding and both vars come from
   `wrangler.jsonc`, so nothing needs adding in the dashboard.
7. **Check it:** submit the form on `/contact` once, then look for the message in the destination
   inbox. Errors are logged in **Workers → Logs** with their `E_*` code.

### Restrictions the docs put on this (Dec 2026)

- The sender must be an address on a domain in this account with Email Routing (or Email Sending)
  enabled. The Worker itself runs fine on `workers.dev`; only the sender is tied to the zone.
- On the Workers Free plan sends are limited to **verified destination addresses** in the account —
  which is what this form does, to one address, and those sends do not count toward daily limits.
  Sending to anyone else needs a Workers Paid plan plus an onboarded Email Sending domain
  (`E_RECIPIENT_PLAN_RESTRICTED` otherwise).
- Per-account daily limits (`E_DAILY_LIMIT_EXCEEDED`), 50 recipients per message, 25 MiB per message.
- Source: <https://developers.cloudflare.com/email-service/api/send-emails/workers-api/> and
  <https://developers.cloudflare.com/email-service/configuration/send-bindings/>.

### Local dev and preview

`pnpm preview` (or `wrangler dev`) simulates the binding: the send resolves with a fake message id
and nothing is delivered. To send real mail from a local Worker, add `"remote": true` to the
`EMAIL` binding or run `wrangler dev --remote` (needs `pnpm exec wrangler login`).

When `EMAIL`, `CONTACT_FROM` or `CONTACT_TO` is missing — a plain `astro dev`, or a preview without
the binding — the route logs the payload, returns a 503 with a message naming the fallback email and
keeps the page's `mailto:` link visible. Nothing throws.

### Limits on the endpoint itself

- 3 submissions per 10 minutes per IP, counted in Worker isolate memory: best effort, reset when the
  isolate is recycled, not shared between isolates or colos. There is no D1 table and no dependency.
- Honeypot field (`website`) and a 2-second minimum fill time drop bot posts silently.
- Length limits: name 80, email 254, message 10–4000 characters; email shape is checked server-side.
  Only `application/x-www-form-urlencoded` and `multipart/form-data` are accepted (415 otherwise),
  `GET` returns 405.
- No Turnstile: adding it needs site keys from Ben's Cloudflare account.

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
