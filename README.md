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

## Availability line

The "Available for contract work" line on the home page hero and on `/contact` comes from
`availability.headline` and `availability.detail` in the frontmatter of
`src/content/pages/home.md` and `src/content/pages/contact.md`. Edit those fields to change the
wording; removing the `availability` block from a page hides that line there.

## RSS feed

`/rss.xml` is generated at build time by `src/pages/rss.xml.ts` from the blog collection via
`getPostsByDate`, so it follows the same scheduled-post cutoff as `/blog` and `sitemap.xml`
(published posts only, newest first) and uses absolute `https://benstokoe.co.uk` URLs. Each item
carries `postDescription` plus a link, and `Layout.astro` advertises the feed with
`<link rel="alternate" type="application/rss+xml">`.

## Security headers and CSP

- `public/_headers` sets HSTS (max-age 31536000, no `includeSubDomains`),
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy:
  strict-origin-when-cross-origin` and `Permissions-Policy: camera=(), microphone=(),
  geolocation=()` on static assets (the Workers assets layer applies `_headers` to prerendered
  HTML, feeds, sitemap and images).
- `src/middleware.ts` applies the same security headers to Worker-rendered responses (the blog
  post route, `/api/contact`) and, for SSR HTML that carries a CSP header, hashes the inline
  scripts in the response body and appends them to `script-src`.
- `security.csp` in `astro.config.mjs` turns on Astro's built-in hashed CSP: `script-src 'self'`
  plus hashes for every inline script (theme init, motion fallback, JSON-LD, theme toggle), and
  `style-src 'self' 'unsafe-inline'` because Astro and the motion helpers emit inline style
  attributes. Prerendered pages get this as a `<meta http-equiv="content-security-policy">`;
  Astro's built-in hashing does not cover authored inline scripts, so `cspInlineScriptHashes` in
  `astro.config.mjs` hashes the emitted inline scripts at build time and appends their hashes to
  the meta tag. If you add an `is:inline` script or change the JSON-LD, the next build rehashes it.
- Clickjacking protection comes from `X-Frame-Options: DENY` in the headers above, since browsers
  ignore a `frame-ancestors` directive delivered in a meta CSP.

## Search Console and indexing

The site ships a sitemap (`/sitemap.xml` with `lastmod` dates derived from post publish dates,
project dates, and the newest content date for `/`, `/blog` and `/work`), a `robots.txt` pointing
at it, and the RSS feed. No verification code is committed; add Ben's own code from Search Console
when verifying:

### Google Search Console — DNS TXT (recommended, covers apex and www)

1. Open <https://search.google.com/search-console> → **Add property** → **Domain** → enter
   `benstokoe.co.uk`.
2. Copy the `google-site-verification=...` TXT value shown.
3. In Cloudflare → `benstokoe.co.uk` → **DNS → Records → Add record**: Type `TXT`, Name `@`,
   Content = the value (no quotes in the Cloudflare UI), TTL Auto. Save.
4. Return to Search Console and click **Verify**. Then **Sitemaps** → enter `sitemap.xml` → Submit.

### Google Search Console — HTML tag (alternative, per-URL property)

1. **Add property** → **URL prefix** → `https://benstokoe.co.uk/`.
2. Choose **HTML tag** and copy the `<meta name="google-site-verification" content="..." />` tag.
3. Paste that tag into the `<head>` of `src/layouts/Layout.astro` (next to the other meta tags),
   build and deploy, then click **Verify**.

Bing Webmaster Tools can import the site from Google Search Console, or add
`https://benstokoe.co.uk` directly (DNS or a meta tag is not required when importing). Submit
`https://benstokoe.co.uk/sitemap.xml` there too.

## Commands

- `pnpm dev` – Astro dev server
- `pnpm build` – production build into `dist/`
- `pnpm preview` – build, then serve the Worker locally with `wrangler dev`
- `pnpm deploy` – build, then `wrangler deploy`
- `pnpm check` – type/content check
- `pnpm lint` – ESLint
- `pnpm og:image` – re-render `public/og-image.png` (1200×630) from `design/og-image.html`
- `pnpm blog:covers` – re-render every blog cover (and the inline schematics) from `design/blog-cover.html`

## Theming

One palette, Catppuccin, in two modes: `catppuccin-mocha` (dark, the default) and
`catppuccin-latte` (light). The theme lives in `data-theme` on `<html>`; there is no build-time
choice.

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
- **Tokens** are in `src/styles/globals.css`: a `:root` / `[data-theme="catppuccin-mocha"]`
  block for Mocha and a `[data-theme="catppuccin-latte"]` block that overrides every one of
  them. Components use those variables, never a literal colour. Text uses `--ink-*` (exposed as
  `text-ink-primary`, `text-ink-secondary`, `text-ink-accent`, `text-ink-info`,
  `text-ink-error`, `text-ink-dim`) while fills, borders and glows use the daisyUI palette
  (`bg-primary`, `bg-base-300`, …). Latte's raw accents measure 2.1–4.8:1 on `#eff1f5`, so the
  `--ink-*` values and the Latte daisyUI accent tokens are those hues deepened in OKLCH (hue and
  chroma kept) until they clear 4.5:1; the raw palette still drives the hero glow, card glow and
  reading-progress bar.
- **Code blocks** (`src/lib/remark-code-blocks.mjs`) render once with both themes' token
  colours as `--token-dark` / `--token-light` custom properties from shiki's
  `catppuccin-mocha` and `catppuccin-latte`, and CSS picks one. Token colours that fall under
  4.5:1 on the block background are nudged in OKLCH too.
- **Client logos** are white marks drawn for a dark background; on Latte they are filtered to
  black silhouettes so they stay visible on the cream page.
- `public/site.webmanifest` has a single `theme_color`, so the installed-app tint stays the
  dark `#1e1e2e` regardless of the visitor's choice; browsers only take a manifest colour at
  install time, and the live `theme-color` meta is what follows the theme.

Changing the palette means a daisyUI entry in `tailwind.config.cjs`, a token block in
`globals.css`, and matching strings in the `Layout.astro` head script and `src/lib/theme.ts`.

## Social card

`public/og-image.png` is generated, not hand-drawn: `design/og-image.html` is the source (Allo from `src/assets/fonts`, Catppuccin Mocha palette, name + role + host), and `scripts/og-image.mjs` serves the repo over a throwaway localhost port, screenshots the page at exactly 1200×630 with a local headless Chrome and writes the PNG. The script uses `CHROME_PATH`, then a Playwright Chromium from the ms-playwright cache, then system Chrome. Edit the HTML, run `pnpm og:image`, commit the PNG.

## Blog covers

Each post's 1200×630 cover is generated, not hand-drawn. `design/blog-cover.html` is the shared template (Catppuccin Mocha ground, Allo title, mono labels and a per-post SVG motif) and `scripts/blog-covers.mjs` reads each post's frontmatter, passes the title, date, tags and motif as query parameters, and screenshots the page at 1200×630 through a local headless Chrome. The motif and caption for every post live in the `covers` map in the script; adding a post means adding an entry there. The same template renders the three inline schematics (`layout=figure`) from the `figures` map. Run `pnpm blog:covers` (or `pnpm blog:covers --only <slug>`), commit the PNGs in `src/assets/blog/`, and point the post's `image` frontmatter at the new file.

Covers use a dark Mocha ground with a thin outer hairline. On the Latte theme they read as a deliberate dark plate inside the rounded card and hero frame, so the same raster works in both themes without a second light variant.

## Contact form (Cloudflare Email Routing)

`/contact` posts to `POST /api/contact`, which validates the submission server-side and sends it
through the Worker's `send_email` binding (`EMAIL` in `wrangler.jsonc`) with `env.EMAIL.send()`,
including both a plain-text and an HTML part. The form enhances with `fetch` when JavaScript is
available and falls back to a plain form post (the endpoint returns a small HTML result page) when
it is not.

### What is configured

| Piece | Value |
| --- | --- |
| Routed zone | `benstokoe.co.uk`, Email Routing on (MX, SPF, DKIM created by Cloudflare) |
| Verified destinations | `benstokoe1@googlemail.com`, `mail@benstokoe.co.uk` |
| Routing rule | `mail@benstokoe.co.uk` → `benstokoe1@googlemail.com`, so replies reach the same inbox |
| Sender (`CONTACT_FROM`) | `website@benstokoe.co.uk` |
| Recipients (`CONTACT_TO`) | `benstokoe1@googlemail.com,mail@benstokoe.co.uk` |
| Binding allowlist | `allowed_destination_addresses: ["benstokoe1@googlemail.com", "mail@benstokoe.co.uk"]` |

Both recipients have to be verified destination addresses: a routing rule on `mail@benstokoe.co.uk`
does not count, the address has to be added under **Email Routing → Destination Addresses** and
verified from the email Cloudflare sends. Until then, sends to it fail with
`E_RECIPIENT_NOT_ALLOWED`.

`CONTACT_TO` is a comma-separated list, and the route sends one message per recipient rather than
one message with several recipients: an unverified or rejected address then loses only its own copy.
The form reports success only when every send succeeds; a partial failure logs the failing
recipient's index and error code (never the address) and shows the visitor the usual failure panel
with the `mailto:` fallback, so the message may already have arrived in the other inbox. Invalid
entries are dropped, and an empty `CONTACT_TO` falls back to `benstokoe1@googlemail.com`.

The sender only has to sit on the routed zone. Sending does not need a mailbox, a routing rule or a
verified destination for `website@benstokoe.co.uk` itself; the zone with Email Routing on is enough.
Add a routing rule for it only if replies to that address should reach Ben.

### Moving the destination to another inbox

1. **Verify the new address:** **Email Routing → Destination Addresses**, add it, then open the
   verification email Cloudflare sends and click **Verify email address**. Unverified destinations
   are rejected.
2. **Point the routing rule at it** if replies to `mail@benstokoe.co.uk` should follow.
3. **Change two lines in `wrangler.jsonc` together:** `vars.CONTACT_TO` and the `EMAIL` binding's
   `allowed_destination_addresses`. If they disagree, sends fail with `E_RECIPIENT_NOT_ALLOWED`.
4. **Deploy and check:** submit the form on `/contact` once and look for the message in the new
   inbox. Errors are logged in **Workers → Logs** with their `E_*` code.

### Restrictions the docs put on this (Dec 2026)

- The sender must be an address on a domain in this account with Email Routing (or Email Sending)
  enabled. The Worker itself runs fine on `workers.dev`; only the sender is tied to the zone.
- On the Workers Free plan sends are limited to **verified destination addresses** in the account —
  which is what this form does, to two addresses, and those sends do not count toward daily limits.
  Sending to anyone else needs a Workers Paid plan plus an onboarded Email Sending domain
  (`E_RECIPIENT_PLAN_RESTRICTED` otherwise).
- Per-account daily limits (`E_DAILY_LIMIT_EXCEEDED`), 50 recipients per message, 25 MiB per message.
- Source: <https://developers.cloudflare.com/email-service/api/send-emails/workers-api/> and
  <https://developers.cloudflare.com/email-service/configuration/send-bindings/>.

### Local dev and preview

`pnpm preview` (or `wrangler dev`) simulates the binding: the send resolves with a fake message id
and nothing is delivered. To send real mail from a local Worker, add `"remote": true` to the
`EMAIL` binding or run `wrangler dev --remote` (needs `pnpm exec wrangler login`).

When `EMAIL` or `CONTACT_FROM` is missing — a plain `astro dev`, or a preview without the binding —
the route logs the payload, returns a 503 with a message naming the fallback email and keeps the
page's `mailto:` link visible. Nothing throws. A missing or empty `CONTACT_TO` is not fatal: it falls
back to `benstokoe1@googlemail.com`.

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
3. The `EMAIL` binding and both `CONTACT_*` vars come from `wrangler.jsonc`, so a Worker created from the dashboard needs nothing added by hand. Both destinations must be verified on the account before a deploy sends to them.

There are no secrets stored in the repository, but one build variable matters:

- **`SITE_URL`** sets canonicals, `og:url`, the JSON-LD `@id`s, `sitemap.xml`, `robots.txt` and the RSS feed. It defaults to `https://benstokoe.co.uk`, so a Workers Builds deploy needs no environment variables. Set it explicitly to override the origin for previews; a build using another origin prints a loud warning.
- Set `REQUIRE_SITE_URL=1` to fail any build whose origin is not the production `https://benstokoe.co.uk`.
