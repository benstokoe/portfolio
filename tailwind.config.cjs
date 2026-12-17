module.exports = {
  content: ["./src/**/*.{astro,html,js,ts,md}"],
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
        },
      },
    },
  },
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
  plugins: [require("@tailwindcss/aspect-ratio"), require("daisyui")],
};
