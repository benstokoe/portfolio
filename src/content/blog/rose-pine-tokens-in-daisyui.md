---
title: "Rosé Pine tokens in daisyUI, and the class names Tailwind can't see"
publishDate: "2026-12-17"
image: "../../assets/blog/rose-pine-tokens-in-daisyui-cover.jpg"
imageAlt: "soft teal and purple glows on a dark background"
tags:
  - "CSS"
  - "Tailwind"
  - "Design Systems"
metaTitle: "Rosé Pine tokens in daisyUI and Tailwind"
metaDescription: "How this site maps Rosé Pine and Rosé Pine Dawn onto daisyUI theme tokens and text-safe ink tokens, plus the dynamic Tailwind class trap, a silent text-bold typo, and motion tokens as CSS variables."
---

A design system is mostly a list of names that stop people arguing. Nobody wants to debate whether a heading is `#c4a7e7` or `#c4a8e8` in a pull request. They want to write `text-primary` and have the answer already be decided.

This site is a small working example. It has two themes, one typeface and a handful of motion values, so there's nowhere to hide. Here's how the tokens are laid out, and the three places they bit me.

> **Updated after publication.** I wrote this when the site had a single dark theme, and Rosé Pine Dawn, a light theme, landed in the same stretch of work. The post went up describing one theme, so I've corrected the config, the snippets and the contrast figures below to match what the repository does now. Where the answer changed because of Dawn, I say so.

## Name colours by job, not by hue

The palette is [Rosé Pine](https://rosepinetheme.com/). Its own names are lovely (iris, rose, foam, gold) but they describe what a colour looks like. daisyUI wants to know what a colour is for. So the whole theme is a translation from one vocabulary to the other:

```js title="tailwind.config.cjs"
daisyui: {
  themes: [
    {
      "rose-pine": {
        primary: "#c4a7e7",
        secondary: "#ebbcba",
        accent: "#9ccfd8",
        neutral: "#26233a",
        "neutral-content": "#e0def4",
        "base-100": "#191724",
        "base-200": "#1f1d2e",
        "base-300": "#26233a",
        "base-content": "#e0def4",
        info: "#f6c177",
        success: "#31748f",
        warning: "#f6c177",
        error: "#eb6f92",
      },
    },
    {
      "rose-pine-dawn": {
        primary: "#907aa9",
        secondary: "#d7827e",
        accent: "#56949f",
        neutral: "#575279",
        "neutral-content": "#faf4ed",
        "base-100": "#faf4ed",
        "base-200": "#fffaf3",
        "base-300": "#f2e9e1",
        "base-content": "#575279",
        info: "#ea9d34",
        success: "#286983",
        warning: "#ea9d34",
        error: "#b4637a",
      },
    },
  ],
},
```

Iris is `primary`, rose is `secondary`, foam is `accent`. The three base values are Rosé Pine's base, surface and overlay, which gives a card somewhere to sit that isn't the page colour. Love becomes `error`. Gold does two jobs, `info` and `warning`, because the palette doesn't have a spare yellow. Dawn is the same list of jobs pointed at Dawn's own colours, so a component asking for `primary` never needs to know which theme it's in. The one entry I had to add by hand is `neutral-content`: left out, daisyUI derives it, and its guess put button text at 4.38:1 on Dawn.

One wrinkle: with daisyUI 2, Tailwind doesn't output the hex you wrote. It converts each value to HSL and exposes it as a CSS variable, so `text-primary` compiles to this:

```css
.text-primary {
  --tw-text-opacity: 1;
  color: hsl(var(--p) / var(--tw-text-opacity, 1));
}
```

That's why `text-primary/50` and friends work. It's also why a theme switch costs nothing: daisyUI writes the first theme's variables on `:root, [data-theme=rose-pine]` and the second's on `[data-theme=rose-pine-dawn]`, so changing one attribute on `<html>` re-points every `--p` and the compiled class doesn't change. You write each hex once per theme.

## A token still has to be readable

Naming a colour by job doesn't mean the job is done well. Pine, the colour I mapped to `success` in the dark theme, is `#31748f`. Here's its contrast against the dark page background, using the WCAG formula:

- Pine on `base-100`: 3.38:1
- Foam on `base-100`: 10.37:1
- Iris on `base-100`: 8.43:1

AA for normal-size text is 4.5:1, and pine doesn't get there. It's a fine fill for a badge or a border. As body text, or as a token in a syntax theme, it's a problem.

Dawn turned that from one failing colour into most of them. Rosé Pine's light palette is lovely on a cream page and poor as text on one. On Dawn's `base-100`, `#faf4ed`:

- Iris `#907aa9`: 3.47:1
- Foam `#56949f`: 3.14:1
- Love `#b4637a`: 3.84:1
- Rose `#d7827e`: 2.60:1
- Gold `#ea9d34`: 2.05:1

Those are fine as fills, borders and glows. As text they all fail. So the daisyUI tokens stopped being enough, and the site grew a second layer: `--ink-*` custom properties for text, one set per theme. In the dark theme the colour ones are the palette values unchanged. In Dawn they're the same hues deepened in OKLCH, lightness lowered until the contrast clears 4.5:1:

```css title="src/styles/globals.css (trimmed)"
:root {
  --ink-primary: #c4a7e7;
  --ink-secondary: #ebbcba;
  --ink-accent: #9ccfd8;
  --ink-info: #f6c177;
  --ink-error: #eb6f92;
}

[data-theme="rose-pine-dawn"] {
  --ink-primary: #7c6794;
  --ink-secondary: #a85855;
  --ink-accent: #3a7883;
  --ink-info: #a65e00;
  --ink-error: #a6576e;
}
```

Tailwind exposes them as `text-ink-primary`, `text-ink-secondary` and so on:

```js title="tailwind.config.cjs"
colors: {
  ink: {
    primary: "var(--ink-primary)",
    secondary: "var(--ink-secondary)",
    accent: "var(--ink-accent)",
    info: "var(--ink-info)",
    error: "var(--ink-error)",
    dim: "var(--ink-dim)",
  },
},
```

Each Dawn tint measures between 4.55:1 and 4.59:1 on `base-100` (iris `#7c6794` 4.55, rose `#a85855` 4.59, foam `#3a7883` 4.58, gold `#a65e00` 4.55, love `#a6576e` 4.57), and a little more on `base-200`. The rule that came out of it: fills and surfaces use the daisyUI tokens (`bg-base-100`, `bg-base-300`), and text uses `ink`. Dawn's own pine, `#286983`, happens to pass at 5.59:1, which is a good reminder that the same job can need a different value on a different surface.

The code blocks on this site run through Shiki with the `rose-pine` and `rose-pine-dawn` themes, which use pine for the keywords. They render once, with each token carrying a dark and a light value as CSS variables and the stylesheet choosing between them. Rosé Pine's own guidance is to read pine as foam on dark, so I keep that swap explicit, and then anything else under 4.5:1 on its block background (Dawn's gold strings land at 2.16:1 on the cream block) gets nudged in OKLCH until it passes:

```js title="src/lib/remark-code-blocks.mjs (trimmed)"
const paletteSwaps = new Map([["#31748f", "#9ccfd8"]]);

const readable = (colour, background) => {
  const swapped = luminance(background) < 0.18 ? paletteSwaps.get(colour.toLowerCase()) : undefined;
  if (swapped) return swapped;

  if (contrast(colour, background) >= minimumContrast) return colour;
  // ...lighten or darken in OKLCH until it clears 4.5:1
};
```

It's an ugly little map. It's also the right kind of ugly: one place, one reason, and a name that says what it is. If I'd changed pine in the theme config, I'd have broken the `success` token for everything else.

## The typo Tailwind never complained about

Headings on this site were supposed to be bold. The page title looked like this:

```html
<h1 class="text-3xl tablet:text-6xl text-bold text-primary">
```

Tailwind has `font-bold`. It does not have `text-bold`. There's no error, no warning and no build failure, because a class name that matches nothing is just a string. The headings quietly inherited the body's `font-light`, and nothing flagged it.

The fix is one word, but there's a second half to it. The body is set light, so heading weight only works if the font can actually draw a 700. Allo is a variable face, and the `@font-face` has to say so:

```css title="src/styles/globals.css"
@font-face {
  font-family: "Allo";
  src: url("../assets/fonts/AlloVariable.woff2") format("woff2");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}
```

The `100 900` range tells the browser the file covers every weight in between. Declare a single weight instead and it will happily fake the rest, which looks about as good as it sounds.

Typography is a token like any other. A weight you can't reliably get is a token that doesn't exist.

## Tailwind reads strings, not intentions

This one catches everybody once. Each page on the site has a colour, set in its front matter: Work is primary, Blog is accent, About is secondary, Contact is info. The page title component builds the class from it, and since the ink tokens arrived the class it builds is `text-ink-*`:

```astro title="src/components/PageTitle.astro (trimmed)"
class={`text-3xl font-bold text-ink-${colour}`}
```

Tailwind never runs your code. It scans source files for complete class names and generates CSS for the ones it finds. `text-ink-${colour}` contains no complete class name, so as far as the scanner is concerned there's nothing to generate. It only works while some other file happens to contain the full class name, which is how it survives right up until someone deletes that file.

There are two fixes, and this repo uses both. The first is a safelist, so the classes exist whatever the scanner sees:

```js title="tailwind.config.cjs"
safelist: [
  "text-primary",
  "text-secondary",
  "text-accent",
  "text-info",
  "text-error",
  "text-ink-primary",
  "text-ink-secondary",
  "text-ink-accent",
  "text-ink-info",
  "text-ink-error",
],
```

The second is a lookup table, so every class name appears in full in the source:

```astro title="src/components/Header.astro"
const textColour: Record<string, string> = {
  primary: "text-ink-primary",
  accent: "text-ink-accent",
  secondary: "text-ink-secondary",
  info: "text-ink-info",
};
```

I prefer the table. It's longer, but you can search for `text-ink-info` and find where it's used. I'd also like a typo in a key to be a type error rather than an invisible no-op, but that table is typed `Record<string, string>`, which accepts any key, so today it isn't. `Record<Colour, string>` would fix that. Having both is a bit redundant: `PageTitle` still builds its class dynamically, so it leans on the safelist. That's also why `text-ink-error` is in there. The 404 page asks for `error` straight from code, not from front matter.

The content schema stops the colour being anything else:

```ts title="src/content.config.ts"
const colour = z.enum(["primary", "secondary", "accent", "info"]);
```

So a page's front matter can only ask for a colour that is a real token. `PageTitle` itself still takes a plain `string`, which is how the 404 gets in around the schema. If you can put the token list in the type, do, all the way down. It's the cheapest design system enforcement there is.

## Motion is a token too

The same thinking applies to timing. The animation values are custom properties in `:root`, and everything else refers to them:

```css title="src/styles/globals.css"
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --duration-press: 120ms;
  --duration-hover: 180ms;
  --duration-enter: 320ms;
}

.btn {
  transition:
    transform var(--duration-press) var(--ease-out),
    background-color 160ms ease,
    color 160ms ease;
}

.btn:active {
  transform: scale(0.97);
}
```

A press is faster than a hover, and a hover is faster than something entering the page. Because those three durations have names, I can change how the site feels in one place. It isn't total, though: the colour fades on `.btn` above are a literal `160ms`, and the card image zoom is a literal `220ms`. Motion leaks the same way colour does. It does make reduced-motion handling straightforward, because the things that move are few and listed together:

```css
@media (prefers-reduced-motion: reduce) {
  .link-underline::after,
  .card-media,
  .btn {
    transition-duration: 1ms;
  }

  .group:hover .card-media,
  .btn:active {
    transform: none;
  }
}
```

None of it depends on the theme. The theme toggle has its own reduced-motion rule, and the timings are identical in light and dark.

## Where it leaks

I'd be selling you something if I stopped there. The palette is tokenised in the Tailwind config, but not everywhere else. A grep of `src/` outside the content folder finds the iris hex `#c4a7e7` seven times. When I first wrote this it was eleven, with copies in the back link hover, the reading progress bar, the contact form styles and the code block chrome. Adding Dawn forced every one of those onto a variable, because a hardcoded dark colour looks wrong on cream. The count fell as a side effect.

Six of the seven are now the dark theme's own definitions in `globals.css`: `--ink-primary`, `--focus-ring`, `--skip-link-bg`, `--field-border-focus`, `--progress-1` and `--code-tab-fg`. That's where a hex belongs, but it's still the same value typed six times rather than one variable pointing at another. The seventh is the real leak: the HTML the contact endpoint returns for visitors without JavaScript. It's a standalone page that can't read the site's stylesheet, so it carries its own copy of both palettes, dark by default and Dawn under `prefers-color-scheme`.

That's the usual shape of a design system in the wild. The tokens exist, and the components written before or outside them keep their own copies. On a larger system, such as the one behind the redesign I built components for at [Eurostar](/work/eurostar), you'd put a check in CI. On a site this size it's a tidy-up pass: alias those six to one variable, and generate the standalone page's palette from the same source.

If you're starting one of these, my order is:

- Name colours by job and put them in one config, with a separate text-safe set if your palette has a light mode.
- Check contrast on every token against every surface it'll sit on, and redo it when you add a theme. A second surface changes the answer.
- Make dynamic class names impossible, with a lookup or a type.
- Give motion the same treatment as colour.
- Grep for raw hex now and then. It's always there.
