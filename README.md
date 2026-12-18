# Ben Stokoe portfolio

Astro site, deployed to Cloudflare Workers. All content lives in markdown under `src/content/`:

- `site/site.md` – name, email, socials, nav, contact blurb
- `pages/*.md` – home, work, about, blog and contact page copy
- `projects/*.md` – work projects (frontmatter + company description as body)
- `blog/*.md` – blog posts (markdown body; images in `src/assets/blog`)

Schemas are in `src/content.config.ts`. Images referenced by content live in `src/assets/`.

This is a pnpm project: `packageManager` pins pnpm 12 and Node 22.23.4+ is required (`engines`). pnpm blocks dependency build scripts by default, so `pnpm-workspace.yaml` lists the ones that are allowed (`allowBuilds`: esbuild, workerd) — keep that list when upgrading them.

Everything except `/blog/[uid]` and `POST /api/contact` is prerendered at build time.

## Scheduled blog posts

A post is published when its `publishDate` (a date, compared in Europe/London — editor time) is on or before the date of the build. `astro.config.mjs` freezes that cutoff into the bundle as `__PUBLISH_CUTOFF__`, and `getPostsByDate` / `getPost` in `src/lib/content.ts` apply it, so a future-dated post is missing from `/blog`, the home page, `sitemap.xml` and the cards, and `/blog/<slug>` returns 404 until a build runs on or after its date. Use those helpers for any new blog query rather than calling `getCollection("blog")` directly.

Nothing rebuilds the site by itself, so a post goes live on the first deploy after its date, not at midnight. For exact-day publication add a daily rebuild: a Cloudflare Cron Trigger on a small Worker that calls a Workers Builds deploy hook, or a scheduled GitHub Action that triggers the same hook. Not set up here.

## Commands

- `pnpm dev` – Astro dev server
- `pnpm build` – production build into `dist/`
- `pnpm preview` – build, then serve the Worker locally with `wrangler dev`
- `pnpm deploy` – build, then `wrangler deploy`
- `pnpm check` – type/content check
- `pnpm lint` – ESLint
- `pnpm og:image` – re-render `public/og-image.png` (1200×630) from `design/og-image.html`

## Theming

Two daisyUI themes, both Rosé Pine: `rose-pine` (dark, the default) and `rose-pine-dawn`
(light). The theme lives in `data-theme` on `<html>`; there is no build-time choice.

- **First visit** follows `prefers-color-scheme`. An inline script in the `<head>` of
  `src/layouts/Layout.astro` picks the theme and sets `data-theme`, `color-scheme` and the
  `theme-color` meta before first paint, so a reload never flashes the other theme.
- **Explicit choice** is stored in `localStorage.theme` (`"light"` or `"dark"`) and wins from
  then on. With no stored choice the site keeps following the system setting.
- **Toggle** is `src/components/ThemeToggle.astro`, rendered in the desktop header, the mobile
  top bar and the mobile drawer. It is a `button` with `aria-pressed` and the accessible name
  "Light theme"; the sun/moon icons cross-fade inside a fixed 44px box so clicking never moves
  the layout. `src/lib/theme.ts` owns the click handler, the `theme-color`/`color-scheme` sync
  and the re-apply on `astro:after-swap` — Astro's ClientRouter rewrites `<html>` attributes on
  navigation and would otherwise drop the theme, which is why the stored choice is the source
  of truth there.
- **Tokens** are in `src/styles/globals.css`: a `:root` block for Rosé Pine (dark) and a
  `[data-theme="rose-pine-dawn"]` block that overrides every one of them. Components use those
  variables, never a literal colour. Text uses `--ink-*` (exposed as `text-ink-primary`,
  `text-ink-secondary`, `text-ink-accent`, `text-ink-info`, `text-ink-error`, `text-ink-dim`)
  while fills, borders and glows use the daisyUI palette (`bg-primary`, `bg-base-300`, …).
  Dawn's raw accents measure 2.0–3.8:1 on cream, so the `--ink-*` values are those hues
  deepened in OKLCH (hue and chroma kept) until they clear 4.5:1; the raw palette still drives
  the hero glow, card glow and reading-progress bar.
- **Code blocks** (`src/lib/remark-code-blocks.mjs`) render once with both themes' token
  colours as `--token-dark` / `--token-light` custom properties from shiki's `rose-pine` and
  `rose-pine-dawn`, and CSS picks one. Token colours that fall under 4.5:1 on the block
  background are nudged in OKLCH too, which is why Rosé Pine's comments read at AA instead of
  3.2:1.
- `public/site.webmanifest` has a single `theme_color`, so the installed-app tint stays the
  dark `#191724` regardless of the visitor's choice; browsers only take a manifest colour at
  install time, and the live `theme-color` meta is what follows the theme.

Adding a third theme means a daisyUI entry in `tailwind.config.cjs`, a token block in
`globals.css`, and a branch in the `Layout.astro` head script and `src/lib/theme.ts`.

## Social card

`public/og-image.png` is generated, not hand-drawn: `design/og-image.html` is the source (Allo from `src/assets/fonts`, Rosé Pine palette, name + role + host), and `scripts/og-image.mjs` serves the repo over a throwaway localhost port, screenshots the page at exactly 1200×630 with a local headless Chrome and writes the PNG. The script uses `CHROME_PATH`, then a Playwright Chromium from the ms-playwright cache, then system Chrome. Edit the HTML, run `pnpm og:image`, commit the PNG.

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

`wrangler.jsonc` at the repo root is the source of truth for the Worker name, compatibility date, vars and bindings. The Astro build adds the entry point and assets: it writes a complete deploy config to `dist/server/wrangler.json` (entry `entry.mjs`, assets `../client`, plus the `ASSETS` binding) and points `.wrangler/deploy/config.json` at it. That redirect is what lets plain `wrangler` commands run from the repo root, so both scripts are short:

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
3. The `EMAIL` binding and both `CONTACT_*` vars come from `wrangler.jsonc`, so a Worker created from the dashboard needs nothing added by hand.

There are no secrets stored in the repository, but one build variable matters:

- **`SITE_URL`** (for example `https://benstokoe.co.uk`) sets canonicals, `og:url`, the JSON-LD `@id`s, `sitemap.xml` and `robots.txt`. Without it the build falls back to the `workers.dev` origin and prints a loud warning; nothing points at the wrong host silently.
- Set `REQUIRE_SITE_URL=1` alongside it to turn that warning into a failed build. Only do that once `SITE_URL` is set in Workers Builds, or deploys will stop.
