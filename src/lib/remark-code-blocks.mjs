import { createHighlighter } from "shiki";
import { visit } from "unist-util-visit";

const darkTheme = "rose-pine";
const lightTheme = "rose-pine-dawn";
const catppuccinDarkTheme = "catppuccin-mocha";
const catppuccinLightTheme = "catppuccin-latte";

const darkCodeBackground = "#1f1d2e";
const lightCodeBackground = "#fffaf3";
const catppuccinDarkCodeBackground = "#181825";
const catppuccinLightCodeBackground = "#e6e9ef";
const minimumContrast = 4.5;

const themeSpecs = [
  {
    suffix: "rose-pine",
    source: "rose",
    mode: "dark",
    background: darkCodeBackground,
  },
  {
    suffix: "rose-pine-dawn",
    source: "rose",
    mode: "light",
    background: lightCodeBackground,
  },
  {
    suffix: "catppuccin-mocha",
    source: "catppuccin",
    mode: "dark",
    background: catppuccinDarkCodeBackground,
  },
  {
    suffix: "catppuccin-latte",
    source: "catppuccin",
    mode: "light",
    background: catppuccinLightCodeBackground,
  },
];

const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const luminance = (hex) => {
  const [r, g, b] = toRgb(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

const toOklab = (hex) => {
  const [r, g, b] = toRgb(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const fromOklab = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return (
    "#" +
    rgb
      .map((c) => Math.round(Math.min(1, Math.max(0, fromLinear(c))) * 255)
        .toString(16)
        .padStart(2, "0"))
      .join("")
  );
};

/*
 * Shiki's Rosé Pine themes are built for reading code in a full editor, not for
 * WCAG: Dawn's gold strings land at 2.2:1 on cream and the dark theme's pine
 * keywords at 3.2:1 on the surface. Nudge only the failing colours, in OKLCH
 * with hue and chroma kept, until they clear 4.5:1 on the block background.
 */
const paletteSwaps = new Map([["#31748f", "#9ccfd8"]]);

const readable = (colour, background) => {
  if (!colour) return colour;

  // Rosé Pine's own guidance is to read `pine` as `foam` on the dark surface;
  // the site has always drawn it that way, so keep it.
  const swapped = luminance(background) < 0.18 ? paletteSwaps.get(colour.toLowerCase()) : undefined;
  if (swapped) return swapped;

  if (contrast(colour, background) >= minimumContrast) return colour;
  const [L, a, b] = toOklab(colour);
  const lighten = luminance(background) < 0.18;
  for (let step = 1; step <= 60; step += 1) {
    const next = Math.min(1, Math.max(0, L + (lighten ? 1 : -1) * step * 0.008));
    const candidate = fromOklab([next, a, b]);
    if (contrast(candidate, background) >= minimumContrast) return candidate;
  }
  return lighten ? "#ffffff" : "#000000";
};

/* With `themes: { light, dark }` shiki hands colours back in `htmlStyle`:
   `color` is the light theme and `--shiki-dark` the dark one. */
const themeColour = (t, suffix) =>
  suffix === "light" ? (t.htmlStyle?.color ?? t.color) : (t.htmlStyle?.["--shiki-dark"] ?? t.color);

const themeFontStyle = (t, suffix) => {
  const value = t.htmlStyle?.[`--shiki-${suffix}-font-style`];
  if (value === "italic") return "italic";
  return (t.fontStyle ?? 0) & 1 ? "italic" : null;
};

const themeFontWeight = (t, suffix) => {
  const value = t.htmlStyle?.[`--shiki-${suffix}-font-weight`];
  if (value === "bold") return "bold";
  return (t.fontStyle ?? 0) & 2 ? "bold" : null;
};

const styleValue = (token, { suffix, mode, background }) => {
  const parts = [
    `--token-${suffix}:${readable(themeColour(token, mode), background)}`,
  ];
  if (themeFontStyle(token, mode)) parts.push(`--token-${suffix}-style:italic`);
  if (themeFontWeight(token, mode)) parts.push(`--token-${suffix}-weight:bold`);
  return parts.join(";");
};

const token = (roseToken, catppuccinToken) => {
  const sources = { rose: roseToken, catppuccin: catppuccinToken };
  const style = themeSpecs
    .map((spec) => styleValue(sources[spec.source], spec))
    .join(";");
  return `<span class="code-token" style="${style}">${escapeHtml(roseToken.content)}</span>`;
};

const tabBar = (title) =>
  `<div class="code-tabbar"><span class="code-tab">${escapeHtml(title)}</span></div>`;

let highlighterPromise;

const getHighlighter = () =>
  (highlighterPromise ??= createHighlighter({
    themes: [darkTheme, lightTheme, catppuccinDarkTheme, catppuccinLightTheme],
    langs: ["javascript", "js", "css", "html", "jsx", "ts", "tsx", "json", "bash", "text"],
  }));

export default function remarkCodeBlocks() {
  return async (tree) => {
    const highlighter = await getHighlighter();

    const nodes = [];
    visit(tree, "code", (node, index, parent) => nodes.push({ node, index, parent }));

    for (const { node, index, parent } of nodes) {
      const lang = highlighter.getLoadedLanguages().includes(node.lang) ? node.lang : "text";
      const title = /title="([^"]*)"/.exec(node.meta ?? "")?.[1];
      const { tokens: roseTokens } = highlighter.codeToTokens(node.value, {
        lang,
        themes: { light: lightTheme, dark: darkTheme },
      });
      const { tokens: catppuccinTokens } = highlighter.codeToTokens(node.value, {
        lang,
        themes: { light: catppuccinLightTheme, dark: catppuccinDarkTheme },
      });
      const width = String(roseTokens.length).length;
      const lines = roseTokens
        .map((line, i) => {
          const catppuccinLine = catppuccinTokens[i] ?? line;
          const spans = line
            .map((roseToken, j) => token(roseToken, catppuccinLine[j] ?? roseToken))
            .join("");
          return `<div class="code-line"><span class="code-line-number" style="width:${width}ch">${i + 1}</span>${spans}<br></div>`;
        })
        .join("");

      parent.children[index] = {
        type: "html",
        value: `<div class="code-block">${title ? tabBar(title) : ""}<pre class="code-pre"><code class="code-body">${lines}</code></pre></div>`,
      };
    }
  };
}
