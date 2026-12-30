import { visit } from "unist-util-visit";

/*
 * A markdown paragraph holding only an image is a figure. Its alt text
 * becomes the caption so screenshots carry a line of context.
 */
export default function remarkFigures() {
  return (tree) => {
    visit(tree, "paragraph", (node, index, parent) => {
      if (!parent || node.children.length !== 1) return;
      const [image] = node.children;
      if (image.type !== "image") return;

      const caption = image.alt?.trim();
      const children = [image];
      if (caption) {
        children.push({
          type: "emphasis",
          data: { hName: "figcaption" },
          children: [{ type: "text", value: caption }],
        });
      }

      parent.children[index] = {
        type: "paragraph",
        data: { hName: "figure" },
        children,
      };
    });
  };
}
