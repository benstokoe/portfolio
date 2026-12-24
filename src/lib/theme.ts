const THEME_STORAGE_KEY = "theme";
const PALETTE_STORAGE_KEY = "palette";

type Mode = "light" | "dark";

export type Palette = "rose-pine" | "catppuccin";

const THEME_NAMES: Record<Palette, Record<Mode, string>> = {
  "rose-pine": { dark: "rose-pine", light: "rose-pine-dawn" },
  catppuccin: { dark: "catppuccin-mocha", light: "catppuccin-latte" },
};

const THEME_COLORS: Record<string, string> = {
  "rose-pine": "#191724",
  "rose-pine-dawn": "#faf4ed",
  "catppuccin-mocha": "#1e1e2e",
  "catppuccin-latte": "#eff1f5",
};

const LIGHT_THEMES = new Set(["rose-pine-dawn", "catppuccin-latte"]);
const DARK_THEMES = new Set(["rose-pine", "catppuccin-mocha"]);

const readStored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const storedTheme = (): Mode | null => {
  const value = readStored(THEME_STORAGE_KEY);
  return value === "light" || value === "dark" ? value : null;
};

const storedPalette = (): Palette | null => {
  const value = readStored(PALETTE_STORAGE_KEY);
  return value === "rose-pine" || value === "catppuccin" ? value : null;
};

const systemTheme = (): Mode =>
  window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";

const resolvePalette = (): Palette => {
  const stored = storedPalette();
  if (stored !== null) return stored;

  return document.documentElement.dataset.palette === "catppuccin" ? "catppuccin" : "rose-pine";
};

/*
 * Astro's ClientRouter rewrites the <html> attributes from the incoming
 * document, which drops data-theme and data-palette mid-navigation, so the
 * stored choices are the source of truth and the attributes are only the
 * fallback when storage is unavailable.
 */
const resolveTheme = (): Mode => {
  const stored = storedTheme();
  if (stored !== null) return stored;

  const attribute = document.documentElement.dataset.theme;
  if (attribute && LIGHT_THEMES.has(attribute)) return "light";
  if (attribute && DARK_THEMES.has(attribute)) return "dark";

  return systemTheme();
};

const applyTheme = (theme: Mode, palette: Palette) => {
  const root = document.documentElement;
  const name = THEME_NAMES[palette][theme];
  root.dataset.theme = name;
  root.dataset.palette = palette;
  root.style.colorScheme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", THEME_COLORS[name]);

  document.querySelectorAll<HTMLElement>("[data-theme-toggle]").forEach((toggle) => {
    toggle.setAttribute("aria-pressed", String(theme === "light"));
  });

  const nextPalette = palette === "catppuccin" ? "Rosé Pine" : "Catppuccin";
  document.querySelectorAll<HTMLElement>("[data-palette-toggle]").forEach((toggle) => {
    toggle.setAttribute("aria-pressed", String(palette === "catppuccin"));
    toggle.setAttribute("aria-label", `Switch to ${nextPalette} palette`);
    toggle.setAttribute("title", `Switch to ${nextPalette} palette`);
  });
};

/*
 * The astro:after-swap and media-query listeners belong to document and window,
 * and <html> is replaced on a ClientRouter navigation, so their once-only guard
 * has to live in module scope or every navigation adds another listener.
 */
let documentBound = false;
let systemBound = false;

export const initTheme = () => {
  applyTheme(resolveTheme(), resolvePalette());

  if (!documentBound) {
    documentBound = true;
    document.addEventListener("astro:after-swap", () =>
      applyTheme(resolveTheme(), resolvePalette()),
    );
  }

  document.querySelectorAll<HTMLElement>("[data-theme-toggle]").forEach((toggle) => {
    if (toggle.dataset.themeReady) return;
    toggle.dataset.themeReady = "true";

    toggle.addEventListener("click", () => {
      const next: Mode = resolveTheme() === "light" ? "dark" : "light";
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Private mode or storage disabled: the choice just does not persist.
      }
      applyTheme(next, resolvePalette());
    });
  });

  document.querySelectorAll<HTMLElement>("[data-palette-toggle]").forEach((toggle) => {
    if (toggle.dataset.paletteReady) return;
    toggle.dataset.paletteReady = "true";

    toggle.addEventListener("click", () => {
      const next: Palette = resolvePalette() === "catppuccin" ? "rose-pine" : "catppuccin";
      try {
        localStorage.setItem(PALETTE_STORAGE_KEY, next);
      } catch {
        // Private mode or storage disabled: the choice just does not persist.
      }
      applyTheme(resolveTheme(), next);
    });
  });
};

export const watchSystemTheme = () => {
  if (systemBound) return;
  systemBound = true;

  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
    if (storedTheme() === null) applyTheme(systemTheme(), resolvePalette());
  });
};
