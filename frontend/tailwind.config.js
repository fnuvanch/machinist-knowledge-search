/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F8F9FB",
        surface: "#FFFFFF",
        subtle: "#F3F4F6",
        ink: "#111827",
        secondary: "#4B5563",
        muted: "#6B7280",
        line: "#E5E7EB",
        "line-strong": "#D1D5DB",
        brand: "var(--brand)",
        "brand-hover": "var(--brand-hover)",
        "brand-soft": "var(--brand-soft)",
        "brand-border": "var(--brand-border)",
        "brand-text": "var(--brand-text)",
      },
      fontFamily: {
        sans: ["IBM Plex Sans", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        serif: ["Source Serif 4", "Georgia", "Iowan Old Style", "Cambria", "serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        control: "8px",
        card: "12px",
      },
    },
  },
  plugins: [],
};
