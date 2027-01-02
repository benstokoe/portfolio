const STORAGE_KEY = "theme";
const LIGHT_ATTRIBUTE = "catppuccin-latte";
const DARK_ATTRIBUTE = "catppuccin-mocha";

const THEME_COLORS = { light: "#f6f2e9", dark: "#1e1e2e" } as const;

export type Theme = keyof typeof THEME_COLORS;

const storedTheme = (): Theme | null => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
};

const systemTheme = (): Theme =>
  window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";

/*
 * Astro's ClientRouter rewrites the <html> attributes from the incoming
 * document, which drops data-theme mid-navigation, so the stored choice is the
 * source of truth and the attribute is only the fallback when storage is
 * unavailable.
 */
const resolveTheme = (): Theme => {
  const stored = storedTheme();
  if (stored !== null) return stored;

  const attribute = document.documentElement.dataset.theme;
  if (attribute === LIGHT_ATTRIBUTE) return "light";
  if (attribute === DARK_ATTRIBUTE) return "dark";

  return systemTheme();
};

const applyTheme = (theme: Theme) => {
  const root = document.documentElement;
  root.dataset.theme = theme === "light" ? LIGHT_ATTRIBUTE : DARK_ATTRIBUTE;
  root.style.colorScheme = theme;

  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute("content", THEME_COLORS[theme]);
  });

  document.querySelectorAll<HTMLElement>("[data-theme-toggle]").forEach((toggle) => {
    toggle.setAttribute("aria-pressed", String(theme === "light"));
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
  applyTheme(resolveTheme());

  if (!documentBound) {
    documentBound = true;
    document.addEventListener("astro:after-swap", () => applyTheme(resolveTheme()));
  }

  document.querySelectorAll<HTMLElement>("[data-theme-toggle]").forEach((toggle) => {
    if (toggle.dataset.themeReady) return;
    toggle.dataset.themeReady = "true";

    toggle.addEventListener("click", () => {
      const next: Theme = resolveTheme() === "light" ? "dark" : "light";
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Private mode or storage disabled: the choice just does not persist.
      }
      applyTheme(next);
    });
  });
};

export const watchSystemTheme = () => {
  if (systemBound) return;
  systemBound = true;

  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
    if (storedTheme() === null) applyTheme(systemTheme());
  });
};
