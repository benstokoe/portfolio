module.exports = {
  content: ["./src/**/*.{astro,html,js,ts,md}"],
  future: {
    hoverOnlyWhenSupported: true,
  },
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
  theme: {
    screens: {
      mob: "375px",
      tablet: "768px",
      laptop: "1024px",
      desktop: "1280px",
      laptopl: "1440px",
    },
    container: {
      screens: {
        xl: "1444px",
      },
      center: true,
      padding: {
        DEFAULT: "1rem",
        tablet: "2rem",
      },
    },
    extend: {
      fontFamily: {
        sans: ["Allo", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        // Text colours that stay legible on each theme's surfaces. Fills and
        // borders use the daisyUI palette tokens; text uses these.
        ink: {
          primary: "var(--ink-primary)",
          secondary: "var(--ink-secondary)",
          accent: "var(--ink-accent)",
          info: "var(--ink-info)",
          error: "var(--ink-error)",
          dim: "var(--ink-dim)",
          meta: "var(--ink-meta)",
        },
      },
    },
  },
  daisyui: {
    themes: [
      {
        "catppuccin-mocha": {
          primary: "#cba6f7",
          secondary: "#f5c2e7",
          accent: "#94e2d5",
          neutral: "#313244",
          "neutral-content": "#cdd6f4",
          "base-100": "#1e1e2e",
          "base-200": "#181825",
          "base-300": "#313244",
          "base-content": "#cdd6f4",
          info: "#f9e2af",
          success: "#a6e3a1",
          warning: "#f9e2af",
          error: "#f38ba8",
        },
      },
      {
        "catppuccin-latte": {
          primary: "#5b21b6",
          secondary: "#9a2364",
          accent: "#0b5d58",
          neutral: "#2a2635",
          "neutral-content": "#f6f2e9",
          "base-100": "#f6f2e9",
          "base-200": "#ede7da",
          "base-300": "#d9d1bf",
          "base-content": "#1f1c28",
          info: "#7a3c00",
          success: "#0a5c2e",
          warning: "#7a3c00",
          error: "#a8001d",
        },
      },
    ],
  },
  plugins: [require("@tailwindcss/aspect-ratio"), require("daisyui")],
};
