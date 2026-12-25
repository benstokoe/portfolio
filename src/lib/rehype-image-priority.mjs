import { visit } from "unist-util-visit";

/* The first image in an article is usually its largest paint, so it should not
   wait for the lazy loader. Later images keep Astro's default lazy loading. */
export default function rehypeImagePriority() {
  return (tree) => {
    let found = false;
    visit(tree, "element", (node) => {
      if (found || node.tagName !== "img") return;
      node.properties.loading = "eager";
      node.properties.fetchpriority = "high";
      found = true;
    });
  };
}
