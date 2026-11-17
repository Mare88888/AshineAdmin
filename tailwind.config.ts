import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        premium: {
          black: "#08080a",
          charcoal: "#0f0f12",
          slate: "#16161a",
          zinc: "#1e1e24",
          graphite: "#27272d",
          accent: "#00b8db",
          "accent-hover": "#00a2c4",
          "accent-light": "#4dd4f0",
          "accent-muted": "rgba(0, 184, 219, 0.2)",
          "accent-glow": "rgba(0, 184, 219, 0.25)",
        },
        "text-primary": "#fafafa",
        "text-secondary": "#a1a1aa",
        "text-muted": "#71717a",
        "text-disabled": "#52525b",
        "border-default": "#27272d",
        error: "#ff3b3b",
        warning: "#ffaa00",
        success: "#34d399",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        sharp: "4px",
        card: "6px",
      },
      boxShadow: {
        "accent-glow": "0 0 24px rgba(0, 184, 219, 0.25)",
        "accent-glow-sm": "0 0 12px rgba(0, 184, 219, 0.2)",
      },
      transitionDuration: {
        ui: "200ms",
      },
    },
  },
  plugins: [],
};

export default config;
