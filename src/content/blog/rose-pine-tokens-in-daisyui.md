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
metaDescription: "How this site maps Rosé Pine onto daisyUI theme tokens, plus the dynamic Tailwind class trap, a silent text-bold typo, and motion tokens as CSS variables."
---

A design system is mostly a list of names that stop people arguing. Nobody wants to debate whether a heading is `#c4a7e7` or `#c4a8e8` in a pull request. They want to write `text-primary` and have the answer already be decided.

This site is a small working example. It has one theme, one typeface and a handful of motion values, so there's nowhere to hide. Here's how the tokens are laid out, and the three places they bit me.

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
  ],
},
```

Iris is `primary`, rose is `secondary`, foam is `accent`. The three base values are Rosé Pine's base, surface and overlay, which gives a card somewhere to sit that isn't the page colour. Love becomes `error`. Gold does two jobs, `info` and `warning`, because the palette doesn't have a spare yellow.

One wrinkle: with daisyUI 2, Tailwind doesn't output the hex you wrote. It converts each value to HSL and exposes it as a CSS variable, so `text-primary` compiles to this:

```css
.text-primary {
  --tw-text-opacity: 1;
  color: hsl(var(--p) / var(--tw-text-opacity));
}
```

That's why `text-primary/50` and friends work. It's also why you only ever write the hex once.

## A token still has to be readable

Naming a colour by job doesn't mean the job is done well. Pine, the colour I mapped to `success`, is `#31748f`. Here's its contrast against the page background, using the WCAG formula:

- Pine on `base-100`: 3.38:1
- Foam on `base-100`: 10.37:1
- Iris on `base-100`: 8.43:1

AA for normal-size text is 4.5:1, and pine doesn't get there. It's a fine fill for a badge or a border. As body text, or as a token in a syntax theme, it's a problem.

The code blocks on this site run through Shiki with the `rose-pine` theme, which uses pine for a few token types. I don't change the theme. I remap that one value at render time:

```js title="src/lib/remark-code-blocks.mjs"
const readableColour = (colour) => (colour?.toLowerCase() === "#31748f" ? "#9ccfd8" : colour);
```

It's an ugly little line. It's also the right kind of ugly: one place, one reason, and a name that says why it exists. If I'd changed pine in the theme config, I'd have broken the `success` token for everything else.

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

This one catches everybody once. Each page on the site has a colour, set in its front matter: Work is primary, Blog is accent, About is secondary, Contact is info. The page title component builds the class from it:

```astro title="src/components/PageTitle.astro (trimmed)"
class={`text-3xl font-bold text-${colour}`}
```

Tailwind never runs your code. It scans source files for complete class names and generates CSS for the ones it finds. `text-${colour}` contains no complete class name, so as far as the scanner is concerned there's nothing to generate. It only works while some other file happens to contain the full class name, which is how it survives right up until someone deletes that file.

There are two fixes, and this repo uses both. The first is a safelist, so the classes exist whatever the scanner sees:

```js title="tailwind.config.cjs"
safelist: ["text-primary", "text-secondary", "text-accent", "text-info", "text-error"],
```

The second is a lookup table, so every class name appears in full in the source:

```astro title="src/components/Header.astro"
const textColour: Record<string, string> = {
  primary: "text-primary",
  accent: "text-accent",
  secondary: "text-secondary",
  info: "text-info",
};
```

I prefer the table. It's longer, but you can search for `text-info` and find where it's used, and a typo in a key is a type error rather than an invisible no-op. Having both is a bit redundant: `PageTitle` still builds its class dynamically, so it leans on the safelist.

The content schema stops the colour being anything else:

```ts title="src/content.config.ts"
const colour = z.enum(["primary", "secondary", "accent", "info"]);
```

So a page can only ask for a colour that is a real token. If you can put the token list in the type, do. It's the cheapest design system enforcement there is.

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
  transition: transform var(--duration-press) var(--ease-out);
}

.btn:active {
  transform: scale(0.97);
}
```

A press is faster than a hover, and a hover is faster than something entering the page. Because those three durations have names, I can change how the whole site feels in one place. They also make the reduced-motion handling straightforward, since everything that moves goes through the same few values:

```css
@media (prefers-reduced-motion: reduce) {
  .btn {
    transition-duration: 1ms;
  }

  .btn:active {
    transform: none;
  }
}
```

## Where it leaks

I'd be selling you something if I stopped there. The palette is tokenised in the Tailwind config, but not everywhere else. A grep of `src/` outside the content folder finds the iris hex `#c4a7e7` eleven times: the focus ring variable, the back link hover, the reading progress bar, the contact form styles, the HTML the contact endpoint returns and the code block chrome. Each is a hand-copied value that would need changing separately.

That's the usual shape of a design system in the wild. The tokens exist, and the components written before or outside them keep their own copies. On a larger system, such as the one behind the redesign I built components for at [Eurostar](/work/eurostar), you'd put a check in CI. On a site this size it's a tidy-up pass: move those values to CSS variables, starting with the ones that would disagree with the theme if I changed it tomorrow.

If you're starting one of these, my order is:

- Name colours by job and put them in one config.
- Check contrast on every token against every surface it'll sit on.
- Make dynamic class names impossible, with a lookup or a type.
- Give motion the same treatment as colour.
- Grep for raw hex now and then. It's always there.
