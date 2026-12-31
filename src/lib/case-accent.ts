export type CaseAccent =
  | "mauve"
  | "rosewater"
  | "green"
  | "pink"
  | "sky"
  | "red"
  | "sapphire"
  | "blue"
  | "peach"
  | "flamingo"
  | "yellow"
  | "lavender";

const ACCENTS: Record<string, CaseAccent> = {
  eurostar: "mauve",
  debenhams: "rosewater",
  "john-lewis": "green",
  "laura-ashley": "pink",
  sky: "sky",
  lego: "red",
  "now-tv": "sapphire",
  checkatrade: "blue",
  glassette: "peach",
  "crafty-party-box": "flamingo",
  "crafty-party-box-v2": "yellow",
  "replatforming-safar-london-to-a-shopify-based-shop": "lavender",
  "a-major-key": "lavender",
};

export function accentFor(slug: string): CaseAccent {
  return ACCENTS[slug] ?? "mauve";
}

export function accentStyle(slug: string): string {
  const accent = accentFor(slug);
  return `--case-accent: var(--cat-${accent}); --case-ink: var(--cat-${accent}-ink);`;
}
