module.exports = {
  content: ["./src/**/*.{astro,html,js,ts,md}"],
  safelist: ["text-primary", "text-secondary", "text-accent", "text-info", "text-error"],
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
  plugins: [require("@tailwindcss/aspect-ratio"), require("daisyui")],
};
