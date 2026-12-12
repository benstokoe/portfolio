import { createHighlighter } from "shiki";
import { visit } from "unist-util-visit";

import theme from "./catppuccin-theme.ts";

const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const blockStyle =
  "color:#cdd6f4;border-radius:4px;overflow:hidden;margin:1em 0;--selection-background:#585b7066;--line-number-color:#7f849c;--tab-border:#181825;--tab-background:#1e1e2e;--tab-color:#cba6f7;--tab-top-border:#cba6f7;--tab-bottom-border:#00000000;color-scheme:dark";

const tabBar = (title) =>
  `<div style="background:#11111b;color:#cba6f7;position:relative;display:flex"><div style="cursor:pointer;background:var(--tab-background);color:var(--tab-color);display:inline-block;padding:0.5em 1em;position:relative;font-family:Segoe WPC,Segoe UI,-apple-system,BlinkMacSystemFont,sans-serif;font-size:13px;border-right:1px solid var(--tab-border)">${escapeHtml(title)}<div style="position:absolute;left:0;top:0;height:1px;z-index:10;background:var(--tab-top-border);width:100%"></div><div style="position:absolute;bottom:0;left:0;height:1px;z-index:10;background:var(--tab-bottom-border);width:100%"></div></div><div style="position:absolute;bottom:0;left:0;width:100%;pointer-events:none;background:#181825;height:1px;z-index:9"></div></div>`;

const token = (t) => {
  const style = [`color:${t.color}`];
  if (t.fontStyle & 1) style.push("font-style:italic");
  if (t.fontStyle & 2) style.push("font-weight:bold");
  return `<span style="${style.join(";")}">${escapeHtml(t.content)}</span>`;
};

let highlighterPromise;

const getHighlighter = () =>
  (highlighterPromise ??= createHighlighter({
    themes: [theme],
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
      const { tokens } = highlighter.codeToTokens(node.value, { lang, theme: theme.name });
      const width = String(tokens.length).length;
      const lines = tokens
        .map(
          (line, i) =>
            `<div style="padding:0 1em"><span><span data-bright-ln="${i + 1}" style="width:${width}ch">${i + 1}</span>${line.map(token).join("")}<br></span></div>`,
        )
        .join("");

      parent.children[index] = {
        type: "html",
        value: `<div data-bright-theme="${theme.name}" style="${blockStyle}">${title ? tabBar(title) : ""}<pre style="margin:0;color:#cdd6f4;background:#1e1e2e;padding:1em 0;overflow:auto"><code style="display:block;min-width:fit-content">${lines}</code></pre></div>`,
      };
    }
  };
}
